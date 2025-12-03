const crypto = require('crypto');
const { getDB } = require('../config/firebase');

// Enhanced security middleware with comprehensive features
class EnhancedSecurity {
  constructor() {
    this.loginAttempts = new Map();
    this.sessions = new Map();
    this.deviceFingerprints = new Map();
    this.transactionLimits = {
      dailyLimit: 100000,
      monthlyLimit: 500000,
      singleTransactionLimit: 50000,
      velocityLimit: 5 // transactions per hour
    };
  }

  // Device fingerprinting middleware
  deviceFingerprinting = (req, res, next) => {
    const fingerprint = {
      userAgent: req.headers['user-agent'],
      acceptLanguage: req.headers['accept-language'],
      acceptEncoding: req.headers['accept-encoding'],
      ip: req.ip,
      timestamp: new Date()
    };
    
    req.deviceFingerprint = fingerprint;
    next();
  };

  // Enhanced session management
  sessionManager = (sessionTimeout = 15 * 60 * 1000) => {
    return (req, res, next) => {
      const sessionId = req.headers['x-session-id'];
      
      if (!sessionId) {
        return res.status(401).json({ 
          success: false, 
          error: 'Session ID required' 
        });
      }

      const session = this.sessions.get(sessionId);
      
      if (!session) {
        return res.status(401).json({ 
          success: false, 
          error: 'Invalid session' 
        });
      }

      const now = new Date();
      const timeSinceActivity = now.getTime() - session.lastActivity.getTime();
      
      if (timeSinceActivity > sessionTimeout) {
        this.sessions.delete(sessionId);
        return res.status(401).json({ 
          success: false, 
          error: 'Session expired' 
        });
      }

      // Update last activity
      session.lastActivity = now;
      req.session = session;
      next();
    };
  };

  // Login attempt tracking and lockout
  loginAttemptTracker = (maxAttempts = 3, lockoutDuration = 30 * 60 * 1000) => {
    return (req, res, next) => {
      const identifier = req.body.mobile || req.ip;
      const attempts = this.loginAttempts.get(identifier) || { count: 0, lockedUntil: null };
      
      // Check if account is locked
      if (attempts.lockedUntil && new Date() < attempts.lockedUntil) {
        const remainingTime = Math.ceil((attempts.lockedUntil - new Date()) / 1000 / 60);
        return res.status(423).json({
          success: false,
          error: `Account locked. Try again in ${remainingTime} minutes.`,
          lockedUntil: attempts.lockedUntil
        });
      }

      // Reset attempts if lockout period has passed
      if (attempts.lockedUntil && new Date() >= attempts.lockedUntil) {
        this.loginAttempts.delete(identifier);
      }

      req.loginAttempts = attempts;
      req.identifier = identifier;
      req.maxAttempts = maxAttempts;
      req.lockoutDuration = lockoutDuration;
      
      next();
    };
  };

  // Record failed login attempt
  recordFailedLogin = (req) => {
    const { identifier, maxAttempts, lockoutDuration } = req;
    const attempts = this.loginAttempts.get(identifier) || { count: 0, lockedUntil: null };
    
    attempts.count++;
    attempts.lastAttempt = new Date();
    
    if (attempts.count >= maxAttempts) {
      attempts.lockedUntil = new Date(Date.now() + lockoutDuration);
      attempts.count = 0; // Reset count after lockout
    }
    
    this.loginAttempts.set(identifier, attempts);
  };

  // Clear login attempts on successful login
  clearLoginAttempts = (identifier) => {
    this.loginAttempts.delete(identifier);
  };

  // MPIN validation middleware
  mpinValidator = async (req, res, next) => {
    const { mpin, userId } = req.body;
    
    if (!mpin || !userId) {
      return res.status(400).json({
        success: false,
        error: 'MPIN and user ID required'
      });
    }

    try {
      // Check MPIN attempts
      const mpinAttempts = this.loginAttempts.get(`mpin_${userId}`) || { count: 0, lockedUntil: null };
      
      if (mpinAttempts.lockedUntil && new Date() < mpinAttempts.lockedUntil) {
        return res.status(423).json({
          success: false,
          error: 'MPIN locked due to multiple failed attempts'
        });
      }

      // Validate MPIN (in real app, compare with hashed MPIN from database)
      const isValidMPIN = await this.validateMPIN(userId, mpin);
      
      if (!isValidMPIN) {
        mpinAttempts.count++;
        mpinAttempts.lastAttempt = new Date();
        
        if (mpinAttempts.count >= 3) {
          mpinAttempts.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 min lockout
        }
        
        this.loginAttempts.set(`mpin_${userId}`, mpinAttempts);
        
        return res.status(401).json({
          success: false,
          error: `Invalid MPIN. ${3 - mpinAttempts.count} attempts remaining.`
        });
      }

      // Clear MPIN attempts on success
      this.loginAttempts.delete(`mpin_${userId}`);
      next();
      
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'MPIN validation failed'
      });
    }
  };

  // Transaction fraud detection
  fraudDetection = (req, res, next) => {
    const { amount, userId, merchantType } = req.body;
    let riskScore = 0;
    const alerts = [];

    // Amount-based risk assessment
    if (amount > this.transactionLimits.singleTransactionLimit) {
      riskScore += 40;
      alerts.push('Transaction exceeds single transaction limit');
    }

    if (amount > 25000) { // Unusual high amount
      riskScore += 25;
      alerts.push('High transaction amount detected');
    }

    // Velocity check (mock implementation)
    const recentTransactions = this.getRecentTransactions(userId, 60 * 60 * 1000); // 1 hour
    if (recentTransactions.length >= this.transactionLimits.velocityLimit) {
      riskScore += 50;
      alerts.push('High transaction velocity detected');
    }

    // Time-based risk (transactions at unusual hours)
    const hour = new Date().getHours();
    if (hour < 6 || hour > 23) {
      riskScore += 15;
      alerts.push('Transaction at unusual time');
    }

    // Device fingerprint check
    if (req.deviceFingerprint) {
      const knownDevice = this.deviceFingerprints.get(userId);
      if (knownDevice && !this.compareDeviceFingerprints(knownDevice, req.deviceFingerprint)) {
        riskScore += 30;
        alerts.push('New or unrecognized device');
      }
    }

    req.riskScore = riskScore;
    req.fraudAlerts = alerts;

    // Block high-risk transactions
    if (riskScore > 80) {
      return res.status(403).json({
        success: false,
        error: 'Transaction blocked due to high fraud risk',
        riskScore,
        alerts
      });
    }

    // Require additional verification for medium-risk transactions
    if (riskScore > 50) {
      req.requireAdditionalAuth = true;
    }

    next();
  };

  // Transaction limits validation
  transactionLimitsValidator = async (req, res, next) => {
    const { amount, userId } = req.body;

    try {
      // Check daily limit
      const dailyTotal = await this.getDailyTransactionTotal(userId);
      if (dailyTotal + amount > this.transactionLimits.dailyLimit) {
        return res.status(403).json({
          success: false,
          error: 'Daily transaction limit exceeded',
          dailyLimit: this.transactionLimits.dailyLimit,
          currentTotal: dailyTotal
        });
      }

      // Check monthly limit
      const monthlyTotal = await this.getMonthlyTransactionTotal(userId);
      if (monthlyTotal + amount > this.transactionLimits.monthlyLimit) {
        return res.status(403).json({
          success: false,
          error: 'Monthly transaction limit exceeded',
          monthlyLimit: this.transactionLimits.monthlyLimit,
          currentTotal: monthlyTotal
        });
      }

      next();
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to validate transaction limits'
      });
    }
  };

  // Enhanced input sanitization
  advancedSanitization = (req, res, next) => {
    const sanitizeValue = (value) => {
      if (typeof value === 'string') {
        return value
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/javascript:/gi, '')
          .replace(/on\w+\s*=/gi, '')
          .replace(/data:text\/html/gi, '')
          .replace(/vbscript:/gi, '')
          .trim();
      }
      return value;
    };

    const sanitizeObject = (obj) => {
      for (let key in obj) {
        if (obj.hasOwnProperty(key)) {
          if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizeObject(obj[key]);
          } else {
            obj[key] = sanitizeValue(obj[key]);
          }
        }
      }
    };

    if (req.body) sanitizeObject(req.body);
    if (req.query) sanitizeObject(req.query);
    if (req.params) sanitizeObject(req.params);

    next();
  };

  // Security event logging
  logSecurityEvent = (userId, eventType, details = {}) => {
    const event = {
      id: crypto.randomUUID(),
      userId,
      eventType,
      timestamp: new Date(),
      details,
      ip: details.ip || 'unknown',
      userAgent: details.userAgent || 'unknown'
    };

    // In production, save to database
    console.log('Security Event:', event);
    return event;
  };

  // Helper methods
  async validateMPIN(userId, mpin) {
    // Mock validation - in production, compare with hashed MPIN from database
    return mpin.length === 6 && /^\d+$/.test(mpin);
  }

  getRecentTransactions(userId, timeWindow) {
    // Mock implementation - in production, query database
    return [];
  }

  compareDeviceFingerprints(known, current) {
    // Simple comparison - in production, use more sophisticated matching
    return known.userAgent === current.userAgent && 
           known.acceptLanguage === current.acceptLanguage;
  }

  async getDailyTransactionTotal(userId) {
    // Mock implementation - in production, sum transactions from database
    return Math.random() * 50000;
  }

  async getMonthlyTransactionTotal(userId) {
    // Mock implementation - in production, sum transactions from database
    return Math.random() * 200000;
  }

  // Create session
  createSession(userId, deviceFingerprint) {
    const sessionId = crypto.randomUUID();
    const session = {
      userId,
      deviceFingerprint,
      loginTime: new Date(),
      lastActivity: new Date(),
      isActive: true
    };
    
    this.sessions.set(sessionId, session);
    this.deviceFingerprints.set(userId, deviceFingerprint);
    
    return sessionId;
  }
}

const enhancedSecurity = new EnhancedSecurity();

module.exports = {
  enhancedSecurity,
  deviceFingerprinting: enhancedSecurity.deviceFingerprinting,
  sessionManager: enhancedSecurity.sessionManager,
  loginAttemptTracker: enhancedSecurity.loginAttemptTracker,
  mpinValidator: enhancedSecurity.mpinValidator,
  fraudDetection: enhancedSecurity.fraudDetection,
  transactionLimitsValidator: enhancedSecurity.transactionLimitsValidator,
  advancedSanitization: enhancedSecurity.advancedSanitization
};