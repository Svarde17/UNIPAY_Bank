const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Create test transactions
router.post('/create-test-transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    const testTransactions = [
      {
        transactionId: `test_${Date.now()}_1`,
        userId,
        amount: 500,
        type: 'debit',
        description: 'Test Payment 1',
        status: 'completed',
        category: 'Food',
        paymentMethod: 'UPI',
        createdAt: new Date().toISOString()
      },
      {
        transactionId: `test_${Date.now()}_2`,
        userId,
        amount: 1000,
        type: 'debit',
        description: 'Test Payment 2',
        status: 'completed',
        category: 'Shopping',
        paymentMethod: 'Razorpay',
        createdAt: new Date().toISOString()
      },
      {
        transactionId: `test_${Date.now()}_3`,
        userId,
        amount: 2000,
        type: 'credit',
        description: 'Money Added',
        status: 'completed',
        category: 'Account Credit',
        paymentMethod: 'Bank Transfer',
        createdAt: new Date().toISOString()
      }
    ];
    
    for (const transaction of testTransactions) {
      await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    }
    
    res.json({
      success: true,
      message: 'Test transactions created',
      transactions: testTransactions
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Reset user data
router.post('/reset-user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    // Delete all transactions
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const batch = db.batch();
    transactionsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    
    // Reset user
    await db.collection('users').doc(userId).set({
      userId,
      name: 'Demo User',
      email: 'demo@unipay.com',
      mobile: '9876543210',
      balance: 0,
      totalSpent: 0,
      createdAt: new Date().toISOString()
    });
    
    res.json({ success: true, message: 'User data reset' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;