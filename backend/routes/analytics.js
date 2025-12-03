const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Get transaction analytics
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    // Get all transactions for user
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    
    // Calculate analytics
    const totalTransactions = transactions.length;
    const completedTransactions = transactions.filter(t => t.status === 'completed');
    const totalSpent = completedTransactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    // Monthly data
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlyTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.createdAt);
      return transactionDate.getMonth() === currentMonth && 
             transactionDate.getFullYear() === currentYear;
    });
    
    const monthlySpent = monthlyTransactions
      .filter(t => t.type === 'debit' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
    
    // Category breakdown
    const categoryBreakdown = {};
    completedTransactions.forEach(t => {
      const category = t.category || 'Others';
      if (!categoryBreakdown[category]) {
        categoryBreakdown[category] = { count: 0, amount: 0 };
      }
      categoryBreakdown[category].count++;
      if (t.type === 'debit') {
        categoryBreakdown[category].amount += t.amount;
      }
    });
    
    // Recent transactions (last 10)
    const recentTransactions = transactions
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);
    
    res.json({
      success: true,
      analytics: {
        totalTransactions,
        totalSpent,
        monthlyTransactions: monthlyTransactions.length,
        monthlySpent,
        categoryBreakdown,
        recentTransactions,
        successRate: totalTransactions > 0 ? 
          (completedTransactions.length / totalTransactions * 100).toFixed(1) : 100
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;