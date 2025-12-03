const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Complete dashboard data endpoint
router.get('/dashboard/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : { balance: 0, totalSpent: 0 };
    
    // Get transactions
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    const totalTransactions = transactions.length;
    const successfulTransactions = transactions.filter(t => t.status === 'completed').length;
    const successRate = totalTransactions > 0 ? (successfulTransactions / totalTransactions * 100) : 100;
    
    // Recent transactions (last 5)
    const recentTransactions = transactions
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);
    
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
    
    const response = {
      success: true,
      user: userData,
      balance: userData.balance || 0,
      accountBalance: userData.balance || 0,
      totalSpending: userData.totalSpent || 0,
      monthlySpending,
      totalTransactions,
      successRate,
      recentTransactions,
      transactions,
      stats: {
        accountBalance: userData.balance || 0,
        totalSpending: userData.totalSpent || 0,
        monthlySpending,
        totalTransactions,
        successRate,
        recentTransactions
      }
    };
    
    console.log(`Dashboard data for ${userId}:`, {
      balance: response.balance,
      transactions: response.totalTransactions,
      successRate: response.successRate
    });
    
    res.json(response);
  } catch (error) {
    console.error('Complete dashboard error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;