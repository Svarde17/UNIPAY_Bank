const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Get account balance and stats
router.get('/account/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    
    // Get transactions
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    const totalSpent = transactions
      .filter(t => t.type === 'debit' && t.status === 'completed')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    
    res.json({
      success: true,
      account: {
        balance: userData.balance || 0,
        totalSpent,
        totalTransactions: transactions.length,
        accountNumber: 'UNIPAY25595529',
        upiId: 'sahilvarde17-1@oksbi'
      },
      transactions: transactions
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10)
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add money to account
router.post('/account/:userId/add-money', async (req, res) => {
  try {
    const { userId } = req.params;
    const { amount } = req.body;
    const db = getDB();
    
    console.log('🚨 BANKING ROUTE ADD-MONEY ENDPOINT CALLED');
    console.log(`Adding ${amount} to user ${userId}`);
    
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    const newBalance = (userData.balance || 0) + parseFloat(amount);
    
    await userRef.update({ 
      balance: newBalance,
      lastTransactionAt: new Date().toISOString()
    });
    
    // Create transaction
    const transaction = {
      transactionId: `add_money_${Date.now()}`,
      userId,
      amount: parseFloat(amount),
      type: 'credit',
      description: 'Money added to account',
      status: 'completed',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      category: 'Account Credit',
      paymentMethod: 'Account Transfer'
    };
    
    await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    
    // Send email to the logged-in user
    try {
      const { getEmailTransporter } = require('../config/email');
      const emailTransporter = getEmailTransporter();
      
      // Try to get email from multiple sources
      let userEmail = userData.email || userData.userEmail;
      
      // If no email in user data, try to get from Firebase Auth
      if (!userEmail || userEmail === 'demo@unipay.com') {
        try {
          const { admin } = require('../config/firebase');
          const userRecord = await admin.auth().getUser(userId);
          userEmail = userRecord.email;
          
          // Update user data with the correct email
          if (userEmail) {
            await db.collection('users').doc(userId).update({ email: userEmail });
          }
        } catch (authError) {
          console.log('Could not get email from Firebase Auth:', authError.message);
        }
      }
      
      // Send email if we have any email
      if (userEmail && userEmail.includes('@')) {
        await emailTransporter.sendMail({
          from: process.env.EMAIL_USER,
          to: userEmail,
          subject: 'UniPay - Money Added Successfully!',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Money Added Successfully!</h2>
              <p>Dear ${userData.name || 'Valued Customer'},</p>
              <p>₹${amount} has been successfully added to your UniPay account.</p>
              <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Transaction ID:</strong> ${transaction.transactionId}</p>
                <p><strong>Amount Added:</strong> ₹${amount}</p>
                <p><strong>New Balance:</strong> ₹${newBalance}</p>
                <p><strong>Date & Time:</strong> ${new Date().toLocaleString()}</p>
              </div>
              <p>Thank you for using UniPay!</p>
              <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply.</p>
            </div>
          `
        });
        console.log(`✅ Email sent to: ${userEmail}`);
      } else {
        console.log('⚠️ No valid email found, skipping email notification');
      }
    } catch (emailError) {
      console.log('❌ Email failed:', emailError.message);
    }
    
    console.log(`✅ Money added: ${newBalance}`);
    
    res.json({
      success: true,
      newBalance,
      transaction,
      message: `₹${amount} added successfully`,
      account: {
        balance: newBalance,
        accountNumber: 'UNIPAY25595529',
        upiId: 'sahilvarde17-1@oksbi'
      }
    });
  } catch (error) {
    console.error('❌ Add money error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;