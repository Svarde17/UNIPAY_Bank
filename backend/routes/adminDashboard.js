const express = require('express');
const router = express.Router();
const fraudDetection = require('../services/fraudDetection');

// Mock data for demonstration
let mockTransactions = [
  {
    id: 'tx_001',
    userId: 'user_1234567890',
    amount: 75000,
    recipient: '9876543210@paytm',
    status: 'pending',
    createdAt: new Date().toISOString(),
    riskScore: 0.85,
    riskLevel: 'HIGH',
    riskFactors: ['Unusual amount', 'New recipient']
  },
  {
    id: 'tx_002',
    userId: 'user_0987654321',
    amount: 25000,
    recipient: 'merchant@upi',
    status: 'pending',
    createdAt: new Date().toISOString(),
    riskScore: 0.65,
    riskLevel: 'MEDIUM',
    riskFactors: ['High velocity', 'Off-hours transaction']
  }
];

let mockUsers = [
  {
    id: 'user_1234567890',
    name: 'HR',
    riskLevel: 'HIGH',
    transactionCount: 10,
    velocity: 0.9,
    isNewUser: false,
    totalAmount: 150000,
    lastTransaction: new Date().toISOString()
  },
  {
    id: 'user_0987654321',
    name: 'MR',
    riskLevel: 'MEDIUM',
    transactionCount: 5,
    velocity: 0.5,
    isNewUser: true,
    totalAmount: 50000,
    lastTransaction: new Date().toISOString()
  }
];

// Get real-time dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    
    // Calculate current hour transactions
    const currentHourTransactions = mockTransactions.filter(tx => 
      new Date(tx.createdAt) > hourAgo
    );
    
    const stats = {
      totalTransactions: mockTransactions.length + Math.floor(Math.random() * 1000),
      totalVolume: mockTransactions.reduce((sum, tx) => sum + tx.amount, 0) + Math.floor(Math.random() * 10000000),
      successRate: 95 + Math.random() * 4,
      avgTransaction: mockTransactions.length > 0 
        ? mockTransactions.reduce((sum, tx) => sum + tx.amount, 0) / mockTransactions.length 
        : 2500,
      currentHourTransactions: currentHourTransactions.length + Math.floor(Math.random() * 50),
      currentHourVolume: currentHourTransactions.reduce((sum, tx) => sum + tx.amount, 0) + Math.floor(Math.random() * 500000),
      lastUpdated: now.toISOString()
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get high-risk transactions
router.get('/high-risk-transactions', async (req, res) => {
  try {
    const highRiskTransactions = mockTransactions.filter(tx => 
      tx.riskScore >= 0.6 && tx.status === 'pending'
    );

    res.json({
      success: true,
      transactions: highRiskTransactions
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user risk profiles
router.get('/user-profiles', async (req, res) => {
  try {
    res.json({
      success: true,
      users: mockUsers
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get risk distribution
router.get('/risk-distribution', async (req, res) => {
  try {
    const totalTransactions = mockTransactions.length;
    const highRisk = mockTransactions.filter(tx => tx.riskScore >= 0.7).length;
    const mediumRisk = mockTransactions.filter(tx => tx.riskScore >= 0.4 && tx.riskScore < 0.7).length;
    const lowRisk = totalTransactions - highRisk - mediumRisk;

    const distribution = {
      low: totalTransactions > 0 ? Math.round((lowRisk / totalTransactions) * 100) : 0,
      medium: totalTransactions > 0 ? Math.round((mediumRisk / totalTransactions) * 100) : 0,
      high: totalTransactions > 0 ? Math.round((highRisk / totalTransactions) * 100) : 0
    };

    res.json({
      success: true,
      distribution
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Handle transaction actions (approve/block/review)
router.post('/transaction-action', async (req, res) => {
  try {
    const { transactionId, action, remarks } = req.body;
    
    const transactionIndex = mockTransactions.findIndex(tx => tx.id === transactionId);
    if (transactionIndex === -1) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    // Update transaction status
    const newStatus = action === 'approve' ? 'approved' : action === 'block' ? 'blocked' : 'pending';
    mockTransactions[transactionIndex].status = newStatus;
    mockTransactions[transactionIndex].actionTakenAt = new Date().toISOString();
    mockTransactions[transactionIndex].remarks = remarks;

    // Log the action
    console.log(`Transaction ${transactionId} ${action}ed by admin`, {
      transactionId,
      action,
      remarks,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Transaction ${action}ed successfully`,
      transaction: mockTransactions[transactionIndex]
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Real-time fraud monitoring endpoint
router.post('/monitor-transaction', async (req, res) => {
  try {
    const { transaction, userHistory } = req.body;
    
    // Use fraud detection service
    const riskAssessment = await fraudDetection.assessTransactionRisk(transaction, userHistory);
    
    // Add to mock transactions if high risk
    if (riskAssessment.level === 'HIGH' || riskAssessment.level === 'MEDIUM') {
      const newTransaction = {
        id: `tx_${Date.now()}`,
        userId: transaction.userId,
        amount: transaction.amount,
        recipient: transaction.recipient,
        status: 'pending',
        createdAt: transaction.createdAt || new Date().toISOString(),
        riskScore: riskAssessment.score,
        riskLevel: riskAssessment.level,
        riskFactors: riskAssessment.factors
      };
      
      mockTransactions.push(newTransaction);
    }

    res.json({
      success: true,
      riskAssessment,
      recommendation: riskAssessment.recommendation
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get AI insights and analytics
router.get('/ai-insights', async (req, res) => {
  try {
    const insights = {
      fraudPrevented: {
        count: Math.floor(Math.random() * 50) + 10,
        amount: Math.floor(Math.random() * 1000000) + 500000
      },
      riskTrends: {
        increasing: ['High-value transactions', 'New user registrations'],
        decreasing: ['Repeat offenders', 'Known fraud patterns']
      },
      recommendations: [
        'Increase monitoring for transactions above ₹50,000',
        'Implement additional verification for new users',
        'Review merchant transaction patterns'
      ],
      mlModelAccuracy: 94.5 + Math.random() * 4,
      lastModelUpdate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    };

    res.json({
      success: true,
      insights
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate fraud report
router.get('/fraud-report', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const report = {
      period: {
        start: startDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        end: endDate || new Date().toISOString()
      },
      summary: {
        totalTransactions: mockTransactions.length,
        flaggedTransactions: mockTransactions.filter(tx => tx.riskScore >= 0.6).length,
        blockedTransactions: mockTransactions.filter(tx => tx.status === 'blocked').length,
        falsePositives: Math.floor(Math.random() * 5),
        amountSaved: Math.floor(Math.random() * 500000) + 100000
      },
      topRiskFactors: [
        { factor: 'Unusual amount', count: 15 },
        { factor: 'High velocity', count: 12 },
        { factor: 'New recipient', count: 8 },
        { factor: 'Off-hours transaction', count: 6 }
      ]
    };

    res.json({
      success: true,
      report
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;