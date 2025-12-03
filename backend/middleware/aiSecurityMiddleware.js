const { aiSecurityEngine } = require('../config/aiSecurity');
const rateLimit = require('express-rate-limit');

// AI-powered security middleware
const aiSecurityMiddleware = async (req, res, next) => {
  try {
    const userId = req.body.userId || req.params.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return next(); // Skip security analysis if no user ID
    }

    // Perform threat detection
    const threatAnalysis = await aiSecurityEngine.detectThreats(req, userId);
    
    // Add security data to request
    req.securityAnalysis = threatAnalysis;
    
    // Check for critical threats
    const criticalThreats = threatAnalysis.threats.filter(t => t.severity === 'CRITICAL');
    
    if (criticalThreats.length > 0) {
      // Log security alert
      aiSecurityEngine.addSecurityAlert({
        userId,
        type: 'CRITICAL_THREAT_BLOCKED',
        severity: 'CRITICAL',
        message: `Blocked request due to: ${criticalThreats.map(t => t.message).join(', ')}`,
        ip: threatAnalysis.deviceFingerprint.ip,
        userAgent: req.headers['user-agent']
      });

      return res.status(403).json({
        success: false,
        error: 'Security threat detected. Access denied.',
        securityCode: 'SEC_001'
      });
    }

    // Check for high-risk behavior
    if (threatAnalysis.overallRisk > 80) {
      // Log security alert
      aiSecurityEngine.addSecurityAlert({
        userId,
        type: 'HIGH_RISK_BEHAVIOR',
        severity: 'HIGH',
        message: `High-risk behavior detected (Risk Score: ${threatAnalysis.overallRisk})`,
        ip: threatAnalysis.deviceFingerprint.ip,
        userAgent: req.headers['user-agent']
      });

      // Require additional verification for high-risk requests
      req.requiresAdditionalVerification = true;
    }

    next();
  } catch (error) {
    console.error('AI Security Middleware Error:', error);
    next(); // Continue on error to avoid breaking the application
  }
};

// Enhanced rate limiting with AI
const aiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: (req) => {
    // Dynamic rate limiting based on security analysis
    if (req.securityAnalysis?.overallRisk > 70) {
      return 5; // Strict limit for high-risk users
    } else if (req.securityAnalysis?.overallRisk > 40) {
      return 20; // Moderate limit for medium-risk users
    }
    return 100; // Normal limit for low-risk users
  },
  message: {
    success: false,
    error: 'Too many requests. Please try again later.',
    securityCode: 'RATE_001'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Transaction security middleware
const transactionSecurityMiddleware = async (req, res, next) => {
  try {
    const { amount, type, userId } = req.body;
    
    if (!amount || !userId) {
      return next();
    }

    // Get user profile for fraud analysis
    const userProfile = await getUserProfile(userId);
    
    // Prepare transaction data
    const transactionData = {
      amount: parseFloat(amount),
      type: type || 'transfer',
      timestamp: new Date().toISOString(),
      location: req.securityAnalysis?.deviceFingerprint?.location
    };

    // Perform AI fraud analysis
    const fraudAnalysis = await aiSecurityEngine.analyzeFraudRisk(
      transactionData,
      userProfile,
      req.securityAnalysis?.deviceFingerprint || {}
    );

    // Add fraud analysis to request
    req.fraudAnalysis = fraudAnalysis;

    // Handle critical risk transactions
    if (fraudAnalysis.riskLevel === 'CRITICAL') {
      aiSecurityEngine.addSecurityAlert({
        userId,
        type: 'FRAUD_ATTEMPT',
        severity: 'CRITICAL',
        message: `Critical fraud risk detected: ${fraudAnalysis.concerns}`,
        amount: amount,
        ip: req.securityAnalysis?.deviceFingerprint?.ip
      });

      return res.status(403).json({
        success: false,
        error: 'Transaction blocked due to security concerns.',
        securityCode: 'FRAUD_001',
        riskScore: fraudAnalysis.riskScore
      });
    }

    // Handle high-risk transactions
    if (fraudAnalysis.riskLevel === 'HIGH') {
      req.requiresManualReview = true;
      
      aiSecurityEngine.addSecurityAlert({
        userId,
        type: 'HIGH_RISK_TRANSACTION',
        severity: 'HIGH',
        message: `High-risk transaction flagged: ${fraudAnalysis.concerns}`,
        amount: amount,
        ip: req.securityAnalysis?.deviceFingerprint?.ip
      });
    }

    next();
  } catch (error) {
    console.error('Transaction Security Middleware Error:', error);
    next();
  }
};

// Helper function to get user profile
async function getUserProfile(userId) {
  try {
    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : {};
    
    // Get recent transactions for pattern analysis
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    
    // Calculate user patterns
    const totalAmount = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    const avgTransaction = transactions.length > 0 ? totalAmount / transactions.length : 0;
    
    const accountAge = userData.createdAt ? 
      Math.floor((Date.now() - new Date(userData.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 0;
    
    const recentTransactionCount = transactions.filter(
      t => Date.now() - new Date(t.createdAt).getTime() < 24 * 60 * 60 * 1000 // Last 24 hours
    ).length;

    return {
      avgTransaction,
      transactionCount: transactions.length,
      accountAge,
      lastLogin: userData.lastLogin,
      recentTransactionCount,
      usualLocations: userData.usualLocations || 'Unknown'
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    return {
      avgTransaction: 0,
      transactionCount: 0,
      accountAge: 0,
      recentTransactionCount: 0
    };
  }
}

module.exports = {
  aiSecurityMiddleware,
  aiRateLimit,
  transactionSecurityMiddleware
};