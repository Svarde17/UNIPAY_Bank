const express = require('express');
const router = express.Router();
const { getUserProfile, updateUserProfile } = require('../controllers/userController');

// Get user profile
router.get('/:userId', getUserProfile);

// Update user profile
router.put('/:userId', updateUserProfile);

// Add money to user account
router.post('/:userId/add-money', async (req, res) => {
  console.log('🔥 USER ROUTE CALLED - /api/users/:userId/add-money');
  try {
    const { userId } = req.params;
    const { amount } = req.body;
    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    const currentBalance = userData.balance || 0;
    const newBalance = currentBalance + parseFloat(amount);
    
    console.log(`💰 Add Money: ${userId} - Current: ${currentBalance}, Adding: ${amount}, New: ${newBalance}`);
    
    // Use set with merge to preserve other user data
    await userRef.set({ 
      balance: newBalance,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    
    // Create transaction record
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
    console.log(`✅ Add Money: Transaction ${transaction.transactionId} recorded`);
    
    // Clear any cached data
    if (req.io) {
      req.io.emit(`user_${userId}`, {
        type: 'balance_updated',
        newBalance,
        transaction
      });
    }
    
    // Send email notification to the logged-in user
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
          console.log(`Got email from Firebase Auth: ${userEmail}`);
          
          // Update user data with the correct email
          if (userEmail) {
            const { getDB } = require('../config/firebase');
            const db = getDB();
            await db.collection('users').doc(userId).update({ email: userEmail });
            console.log(`Updated user email in database: ${userEmail}`);
          }
        } catch (authError) {
          console.log('Could not get email from Firebase Auth:', authError.message);
        }
      }
      
      // Send email if we have any email
      if (userEmail && userEmail.includes('@')) {
        console.log(`Sending email notification to: ${userEmail}`);
        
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
        console.log(`✅ Email sent successfully to ${userEmail}`);
      } else {
        console.log('⚠️ No valid email found, skipping email notification');
      }
    } catch (emailError) {
      console.log('❌ Email notification failed:', emailError.message);
    }
    
    res.json({
      success: true,
      newBalance,
      transaction,
      message: `₹${amount} added successfully`,
      user: { balance: newBalance }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;