const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');
const cacheService = require('../services/cacheService');

// Get transaction details
router.get('/:transactionId', async (req, res) => {
  try {
    const { transactionId } = req.params;
    const db = getDB();
    const transactionDoc = await db.collection('transactions').doc(transactionId).get();

    if (!transactionDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      transaction: transactionDoc.data()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get user transactions with caching
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;
    const db = getDB();
    
    // Get all transactions for the user (without orderBy to avoid index requirement)
    const transactionsRef = db.collection('transactions')
      .where('userId', '==', userId)
      .limit(parseInt(limit));
    
    const snapshot = await transactionsRef.get();
    const userTransactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log(`📋 Found ${userTransactions.length} transactions for user ${userId}`);

    // Sort in memory instead of database
    const sortedTransactions = userTransactions
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, parseInt(limit));
    
    console.log(`📋 Transactions for ${userId}: ${sortedTransactions.length} found`);
    
    res.json({
      success: true,
      transactions: sortedTransactions,
      count: sortedTransactions.length,
      // Add stats for frontend
      totalTransactions: sortedTransactions.length,
      successfulTransactions: sortedTransactions.filter(t => t.status === 'completed').length,
      successRate: sortedTransactions.length > 0 ? 
        (sortedTransactions.filter(t => t.status === 'completed').length / sortedTransactions.length * 100) : 100
    });
  } catch (error) {
    console.error('Transaction fetch error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;