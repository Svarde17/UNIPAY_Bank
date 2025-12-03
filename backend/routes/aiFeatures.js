const express = require('express');
const router = express.Router();
const { getGeminiResponse, isGeminiAvailable } = require('../config/gemini');

// AI-Powered Financial Advisor
router.post('/financial-advisor', async (req, res) => {
  try {
    const { userId, query } = req.body;
    
    if (!isGeminiAvailable()) {
      return res.status(503).json({
        success: false,
        error: 'AI Financial Advisor temporarily unavailable'
      });
    }

    // Get user financial data
    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    let userFinancialProfile = '';
    if (userId) {
      const userDoc = await db.collection('users').doc(userId).get();
      const transactionsSnapshot = await db.collection('transactions')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get();
      
      const userData = userDoc.exists ? userDoc.data() : {};
      const transactions = transactionsSnapshot.docs.map(doc => doc.data());
      
      const totalSpent = transactions
        .filter(t => t.type === 'debit')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      
      const avgMonthlySpending = totalSpent / Math.max(1, transactions.length);
      
      userFinancialProfile = `
User Financial Profile:
- Current Balance: ₹${userData.balance || 0}
- Monthly Spending: ₹${avgMonthlySpending.toFixed(0)}
- Total Transactions: ${transactions.length}
- Account Age: ${userData.createdAt ? Math.floor((Date.now() - new Date(userData.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 0} days
      `;
    }

    const advisorPrompt = `You are UniPay's AI Financial Advisor. Provide personalized financial advice based on the user's profile and query.

${userFinancialProfile}

User Query: ${query}

Provide specific, actionable advice focusing on:
1. UniPay investment options (SIP, Mutual Funds, FD)
2. UniPay loan products if relevant
3. Budgeting and saving strategies
4. UniPay features that can help achieve financial goals

Keep response under 250 words, professional yet friendly.`;

    const advice = await getGeminiResponse(advisorPrompt, userFinancialProfile, []);
    
    res.json({
      success: true,
      advice: advice,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Financial Advisor Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to provide financial advice at the moment'
    });
  }
});

// AI-Powered Expense Analysis
router.post('/expense-analysis', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID required'
      });
    }

    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    // Get last 30 days transactions
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .where('createdAt', '>=', thirtyDaysAgo.toISOString())
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    
    if (transactions.length === 0) {
      return res.json({
        success: true,
        analysis: 'No transactions found in the last 30 days. Start using UniPay services to get personalized expense insights!',
        insights: []
      });
    }

    // Categorize expenses
    const categories = {};
    let totalSpent = 0;
    
    transactions.forEach(txn => {
      if (txn.type === 'debit') {
        const category = txn.category || 'Other';
        categories[category] = (categories[category] || 0) + (txn.amount || 0);
        totalSpent += txn.amount || 0;
      }
    });

    const analysisPrompt = `Analyze this user's spending pattern and provide insights:

Spending Categories (Last 30 days):
${Object.entries(categories).map(([cat, amount]) => `- ${cat}: ₹${amount.toLocaleString()}`).join('\n')}

Total Spent: ₹${totalSpent.toLocaleString()}
Number of Transactions: ${transactions.length}

Provide:
1. Spending pattern analysis
2. Areas for potential savings
3. UniPay features that can help optimize spending
4. Personalized recommendations

Keep response under 200 words, actionable and specific to UniPay services.`;

    const analysis = await getGeminiResponse(analysisPrompt, '', []);
    
    res.json({
      success: true,
      analysis: analysis,
      categories: categories,
      totalSpent: totalSpent,
      transactionCount: transactions.length,
      period: '30 days'
    });

  } catch (error) {
    console.error('Expense Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to analyze expenses at the moment'
    });
  }
});

// AI-Powered Investment Recommendations
router.post('/investment-recommendations', async (req, res) => {
  try {
    const { userId, riskProfile, investmentGoal, timeHorizon, monthlyAmount } = req.body;
    
    if (!isGeminiAvailable()) {
      return res.status(503).json({
        success: false,
        error: 'AI Investment Advisor temporarily unavailable'
      });
    }

    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    let userContext = '';
    if (userId) {
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.exists ? userDoc.data() : {};
      userContext = `User Balance: ₹${userData.balance || 0}`;
    }

    const investmentPrompt = `You are UniPay's AI Investment Advisor. Provide personalized investment recommendations.

User Profile:
${userContext}
- Risk Profile: ${riskProfile || 'Moderate'}
- Investment Goal: ${investmentGoal || 'Wealth Creation'}
- Time Horizon: ${timeHorizon || '5+ years'}
- Monthly Investment: ₹${monthlyAmount || 5000}

UniPay Investment Options:
- Equity Mutual Funds: 12-15% expected returns, high risk
- Debt Mutual Funds: 6-8% expected returns, low risk
- Hybrid Funds: 8-12% expected returns, moderate risk
- ELSS Funds: Tax saving + 10-14% returns
- SIP: Start from ₹500/month
- Fixed Deposits: 6.5% assured returns

Provide:
1. Recommended portfolio allocation
2. Specific UniPay fund suggestions
3. SIP strategy
4. Risk management tips

Keep response under 250 words, specific to UniPay investment platform.`;

    const recommendations = await getGeminiResponse(investmentPrompt, userContext, []);
    
    res.json({
      success: true,
      recommendations: recommendations,
      riskProfile: riskProfile,
      suggestedAllocation: {
        equity: riskProfile === 'Aggressive' ? 70 : riskProfile === 'Conservative' ? 30 : 50,
        debt: riskProfile === 'Aggressive' ? 20 : riskProfile === 'Conservative' ? 60 : 35,
        hybrid: riskProfile === 'Aggressive' ? 10 : riskProfile === 'Conservative' ? 10 : 15
      }
    });

  } catch (error) {
    console.error('Investment Recommendations Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to provide investment recommendations'
    });
  }
});

// AI-Powered Fraud Detection Analysis
router.post('/fraud-analysis', async (req, res) => {
  try {
    const { transactionData, userId } = req.body;
    
    if (!isGeminiAvailable()) {
      return res.status(503).json({
        success: false,
        riskScore: 0,
        message: 'Fraud detection temporarily unavailable'
      });
    }

    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    // Get user's transaction history for pattern analysis
    const userTransactions = await db.collection('transactions')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();
    
    const recentTransactions = userTransactions.docs.map(doc => doc.data());
    
    const fraudPrompt = `Analyze this transaction for potential fraud based on user's pattern:

Current Transaction:
- Amount: ₹${transactionData.amount}
- Type: ${transactionData.type}
- Time: ${transactionData.timestamp}
- Location: ${transactionData.location || 'Unknown'}
- Device: ${transactionData.device || 'Unknown'}

User's Recent Pattern:
${recentTransactions.slice(0, 5).map((txn, i) => 
  `${i+1}. ₹${txn.amount} - ${txn.type} - ${new Date(txn.createdAt).toLocaleDateString()}`
).join('\n')}

Analyze for:
1. Unusual amount patterns
2. Time/location anomalies  
3. Device/behavior changes
4. Frequency patterns

Provide risk score (0-100) and brief explanation. Focus on UniPay security features.`;

    const analysis = await getGeminiResponse(fraudPrompt, '', []);
    
    // Extract risk score from AI response (simple parsing)
    const riskScoreMatch = analysis.match(/risk score:?\s*(\d+)/i) || analysis.match(/(\d+)%/);
    const riskScore = riskScoreMatch ? parseInt(riskScoreMatch[1]) : 25;
    
    res.json({
      success: true,
      riskScore: riskScore,
      analysis: analysis,
      recommendation: riskScore > 70 ? 'Block transaction and verify user' : 
                     riskScore > 40 ? 'Require additional verification' : 
                     'Proceed with transaction'
    });

  } catch (error) {
    console.error('Fraud Analysis Error:', error);
    res.status(500).json({
      success: false,
      riskScore: 0,
      error: 'Fraud analysis unavailable'
    });
  }
});

module.exports = router;