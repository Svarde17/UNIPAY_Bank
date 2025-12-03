const { getDB } = require('../config/firebase');
const cacheService = require('../services/cacheService');

const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    console.log(`🔍 Getting user profile for: ${userId}`);
    let userDoc = await db.collection('users').doc(userId).get();
    console.log(`📄 User document exists: ${userDoc.exists}`);
    
    // If user doesn't exist, try to find by email
    if (!userDoc.exists) {
      try {
        const { admin } = require('../config/firebase');
        const userRecord = await admin.auth().getUser(userId);
        if (userRecord.email) {
          // Search for existing user with same email
          const emailQuery = await db.collection('users')
            .where('email', '==', userRecord.email)
            .limit(1)
            .get();
          
          if (!emailQuery.empty) {
            const existingUser = emailQuery.docs[0];
            console.log(`🔗 Found existing account for email ${userRecord.email}: ${existingUser.id}`);
            
            // Copy existing user data to new userId
            const existingData = existingUser.data();
            await db.collection('users').doc(userId).set({
              ...existingData,
              userId,
              updatedAt: new Date().toISOString()
            }, { merge: true });
            
            // Re-fetch the document
            userDoc = await db.collection('users').doc(userId).get();
          }
        }
      } catch (error) {
        console.log('Error linking accounts:', error.message);
      }
    }
    
    if (!userDoc.exists) {
      console.log(`⚠️ User ${userId} not found in database - this should not happen after login`);
      
      // Try to get email from Firebase Auth first
      let userEmail = 'demo@unipay.com';
      let userName = 'Demo User';
      
      try {
        const { admin } = require('../config/firebase');
        const userRecord = await admin.auth().getUser(userId);
        if (userRecord.email) {
          userEmail = userRecord.email;
          userName = userRecord.displayName || userRecord.email.split('@')[0];
        }
      } catch (authError) {
        console.log('Could not get user from Firebase Auth:', authError.message);
      }
      
      // Only create minimal user data - don't overwrite existing balance/transactions
      const defaultUser = {
        userId,
        name: userName,
        email: userEmail,
        createdAt: new Date().toISOString()
      };
      
      // Use merge: true to avoid overwriting existing data
      await db.collection('users').doc(userId).set(defaultUser, { merge: true });
      
      // Re-fetch the document to get any existing data that was preserved
      userDoc = await db.collection('users').doc(userId).get();
    }
    
    const userData = userDoc.data();
    console.log(`📊 Existing user data:`, {
      balance: userData.balance,
      totalSpent: userData.totalSpent,
      email: userData.email
    });
    
    // Fix missing fields in existing user documents
    if (userData.balance === undefined || userData.totalSpent === undefined) {
      console.log(`🔧 Fixing missing fields for user ${userId}`);
      const fixedData = {
        balance: userData.balance || 0,
        totalSpent: userData.totalSpent || 0,
        updatedAt: new Date().toISOString()
      };
      await db.collection('users').doc(userId).set(fixedData, { merge: true });
      // Update userData with fixed values
      userData.balance = fixedData.balance;
      userData.totalSpent = fixedData.totalSpent;
    }
    
    // Calculate real-time stats from transactions
    let transactions = [];
    let calculatedTotalSpent = 0;
    
    try {
      const transactionsSnapshot = await db.collection('transactions')
        .where('userId', '==', userId)
        .get();
      
      transactions = transactionsSnapshot.docs.map(doc => doc.data());
      calculatedTotalSpent = transactions
        .filter(t => t.type === 'debit' && t.status === 'completed')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
    } catch (error) {
      console.log('Transaction query failed, using cached data');
    }
    
    // Keep the higher value between stored and calculated
    const finalTotalSpent = Math.max(calculatedTotalSpent, userData.totalSpent || 0);
    
    // Calculate dashboard stats
    const totalTransactions = transactions.length;
    const successfulTransactions = transactions.filter(t => t.status === 'completed').length;
    const successRate = totalTransactions > 0 ? (successfulTransactions / totalTransactions * 100) : 100;
    
    // Update user data with calculated values (preserve existing data)
    const updatedUserData = {
      ...userData,
      totalSpent: finalTotalSpent,
      transactionCount: totalTransactions,
      successRate,
      // Dashboard stats
      accountBalance: userData.balance || 0,
      totalSpending: finalTotalSpent,
      monthlySpending: 0,
      totalTransactions,
      recentTransactions: transactions
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 5)
    };
    
    // Update stored totalSpent if calculated value is higher
    if (finalTotalSpent > (userData.totalSpent || 0)) {
      try {
        await db.collection('users').doc(userId).set({
          totalSpent: finalTotalSpent,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        console.log(`💰 Updated totalSpent for ${userId}: ${finalTotalSpent}`);
      } catch (updateError) {
        console.log('Failed to update totalSpent:', updateError.message);
      }
    }
    
    console.log(`👤 User data for ${userId}:`, {
      balance: updatedUserData.balance,
      transactions: updatedUserData.totalTransactions,
      successRate: updatedUserData.successRate,
      totalSpent: finalTotalSpent
    });
    
    res.json({ success: true, user: updatedUserData });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    const db = getDB();
    
    // Use set with merge to avoid overwriting existing fields
    await db.collection('users').doc(userId).set({
      ...updateData,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    
    // Clear cache
    cacheService.delete(`user:${userId}`);
    
    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile
};