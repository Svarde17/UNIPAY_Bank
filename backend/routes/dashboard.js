const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Get dynamic dashboard stats
router.get('/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : { balance: 0, totalSpent: 0 };
    
    // Get transactions (simplified query)
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Calculate stats
    const totalTransactions = transactions.length;
    const successfulTransactions = transactions.filter(t => t.status === 'completed').length;
    const successRate = totalTransactions > 0 ? (successfulTransactions / totalTransactions * 100).toFixed(1) : 0;
    
    // Recent transactions (last 5)
    const recentTransactions = transactions
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
      .map(t => ({
        id: t.transactionId,
        description: t.description,
        amount: t.amount,
        type: t.type,
        date: t.createdAt,
        status: t.status
      }));
    
    // Monthly spending
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlySpending = transactions
      .filter(t => {
        const transactionDate = new Date(t.createdAt);
        return transactionDate.getMonth() === currentMonth && 
               transactionDate.getFullYear() === currentYear &&
               t.type === 'debit';
      })
      .reduce((sum, t) => sum + t.amount, 0);
    
    const stats = {
      accountBalance: userData.balance || 0,
      totalSpending: userData.totalSpent || 0,
      monthlySpending,
      totalTransactions,
      successRate: parseFloat(successRate),
      recentTransactions
    };
    
    console.log(`📊 Dashboard Stats for ${userId}:`, {
      balance: stats.accountBalance,
      transactions: stats.totalTransactions,
      successRate: stats.successRate
    });
    
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;