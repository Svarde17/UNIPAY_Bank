const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Quick pay to merchant mobile
router.post('/', async (req, res) => {
  try {
    const { userId, merchantMobile, amount, description } = req.body;
    const db = getDB();
    
    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    if (userData.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }
    
    // Update user balance
    const newBalance = userData.balance - amount;
    await db.collection('users').doc(userId).update({
      balance: newBalance,
      totalSpent: (userData.totalSpent || 0) + amount,
      lastTransactionAt: new Date().toISOString()
    });
    
    // Create transaction
    const transaction = {
      transactionId: `quickpay_${Date.now()}`,
      userId,
      amount,
      type: 'debit',
      description: description || `Quick pay to ${merchantMobile}`,
      merchantMobile,
      status: 'completed',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      category: 'Quick Pay',
      paymentMethod: 'Quick Pay'
    };
    
    await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    
    // Send email notification
    try {
      const { getEmailTransporter } = require('../config/email');
      const emailTransporter = getEmailTransporter();
      
      await emailTransporter.sendMail({
        from: process.env.EMAIL_USER,
        to: userData.email,
        subject: 'UniPay - Quick Payment Successful!',
        html: `
          <h2>Quick Payment Successful!</h2>
          <p>Dear ${userData.name},</p>
          <p>₹${amount} has been sent to ${merchantMobile}</p>
          <p><strong>Transaction ID:</strong> ${transaction.transactionId}</p>
          <p><strong>Remaining Balance:</strong> ₹${newBalance}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p>Thank you for using UniPay!</p>
        `
      });
    } catch (emailError) {
      console.log('Email failed:', emailError.message);
    }
    
    res.json({
      success: true,
      transaction,
      newBalance,
      message: `₹${amount} sent successfully to ${merchantMobile}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Confirm quick pay transaction
router.post('/confirm', async (req, res) => {
  try {
    const { userId, merchantMobile, amount, description } = req.body;
    const db = getDB();
    
    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    if (userData.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }
    
    // Update user balance
    const newBalance = userData.balance - amount;
    await db.collection('users').doc(userId).update({
      balance: newBalance,
      totalSpent: (userData.totalSpent || 0) + amount,
      lastTransactionAt: new Date().toISOString()
    });
    
    // Create transaction
    const transaction = {
      transactionId: `quickpay_${Date.now()}`,
      userId,
      amount,
      type: 'debit',
      description: description || `Quick pay to ${merchantMobile}`,
      merchantMobile,
      status: 'completed',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      category: 'Quick Pay',
      paymentMethod: 'Quick Pay'
    };
    
    await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    
    // Send email notification
    try {
      const { getEmailTransporter } = require('../config/email');
      const emailTransporter = getEmailTransporter();
      
      await emailTransporter.sendMail({
        from: process.env.EMAIL_USER,
        to: userData.email,
        subject: 'UniPay - Quick Payment Successful!',
        html: `
          <h2>Quick Payment Successful!</h2>
          <p>Dear ${userData.name},</p>
          <p>₹${amount} has been sent to ${merchantMobile}</p>
          <p><strong>Transaction ID:</strong> ${transaction.transactionId}</p>
          <p><strong>Remaining Balance:</strong> ₹${newBalance}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p>Thank you for using UniPay!</p>
        `
      });
    } catch (emailError) {
      console.log('Email failed:', emailError.message);
    }
    
    res.json({
      success: true,
      transaction,
      newBalance,
      message: `₹${amount} sent successfully to ${merchantMobile}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;