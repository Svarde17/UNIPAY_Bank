export const SECURITY_CONFIG = {
  // Session Management
  SESSION_TIMEOUT: 15 * 60 * 1000, // 15 minutes
  SESSION_WARNING_TIME: 13 * 60 * 1000, // 13 minutes (2 min warning)
  
  // Authentication
  MAX_LOGIN_ATTEMPTS: 3,
  LOCKOUT_DURATION: 30 * 60 * 1000, // 30 minutes
  MPIN_LENGTH: 6,
  
  // Transaction Limits
  TRANSACTION_LIMITS: {
    DAILY_LIMIT: 100000, // ₹1,00,000
    MONTHLY_LIMIT: 500000, // ₹5,00,000
    SINGLE_TRANSACTION_LIMIT: 50000, // ₹50,000
    VELOCITY_LIMIT: 5, // 5 transactions per hour
    MIN_AMOUNT: 1,
    MAX_AMOUNT: 50000
  },
  
  // Risk Assessment Thresholds
  RISK_THRESHOLDS: {
    LOW: 30,
    MEDIUM: 50,
    HIGH: 70,
    CRITICAL: 90
  },
  
  // Fraud Detection Rules
  FRAUD_RULES: {
    UNUSUAL_AMOUNT_MULTIPLIER: 3, // 3x average transaction
    VELOCITY_CHECK_WINDOW: 60 * 60 * 1000, // 1 hour
    UNUSUAL_TIME_START: 23, // 11 PM
    UNUSUAL_TIME_END: 6, // 6 AM
    HIGH_AMOUNT_THRESHOLD: 25000, // ₹25,000
    DEVICE_CHANGE_RISK: 30,
    LOCATION_CHANGE_RISK: 25,
    TIME_RISK: 15
  },
  
  // Input Validation
  INPUT_VALIDATION: {
    MAX_INPUT_LENGTH: 1000,
    ALLOWED_CHARACTERS: /^[a-zA-Z0-9\s@._-]+$/,
    PHONE_PATTERN: /^[6-9]\d{9}$/,
    EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    UPI_PATTERN: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/
  },
  
  // Rate Limiting
  RATE_LIMITS: {
    AUTH_REQUESTS: { windowMs: 15 * 60 * 1000, max: 5 },
    PAYMENT_REQUESTS: { windowMs: 60 * 1000, max: 10 },
    GENERAL_REQUESTS: { windowMs: 15 * 60 * 1000, max: 100 },
    OTP_REQUESTS: { windowMs: 60 * 1000, max: 3 }
  }
};

export const SECURITY_MESSAGES = {
  SESSION_EXPIRED: 'Your session has expired. Please login again.',
  ACCOUNT_LOCKED: 'Account temporarily locked due to multiple failed attempts.',
  INVALID_MPIN: 'Invalid MPIN. Please try again.',
  TRANSACTION_BLOCKED: 'Transaction blocked due to security concerns.',
  HIGH_RISK_TRANSACTION: 'This transaction requires additional verification.',
  DEVICE_NOT_RECOGNIZED: 'New device detected. Additional verification required.',
  UNUSUAL_ACTIVITY: 'Unusual activity detected on your account.',
  FRAUD_ALERT: 'Potential fraudulent activity detected.',
  LIMIT_EXCEEDED: 'Transaction limit exceeded.',
  INVALID_INPUT: 'Invalid input detected. Please check your data.'
};

export const SecurityUtils = {
  isHighRiskTime: (): boolean => {
    const hour = new Date().getHours();
    return hour >= SECURITY_CONFIG.FRAUD_RULES.UNUSUAL_TIME_START || 
           hour <= SECURITY_CONFIG.FRAUD_RULES.UNUSUAL_TIME_END;
  },
  
  calculateRiskScore: (factors: {
    amount?: number;
    averageAmount?: number;
    isNewDevice?: boolean;
    isUnusualTime?: boolean;
    velocityCount?: number;
    isHighAmount?: boolean;
  }): number => {
    let score = 0;
    
    if (factors.amount && factors.averageAmount) {
      if (factors.amount > factors.averageAmount * SECURITY_CONFIG.FRAUD_RULES.UNUSUAL_AMOUNT_MULTIPLIER) {
        score += 25;
      }
    }
    
    if (factors.isNewDevice) score += SECURITY_CONFIG.FRAUD_RULES.DEVICE_CHANGE_RISK;
    if (factors.isUnusualTime) score += SECURITY_CONFIG.FRAUD_RULES.TIME_RISK;
    if (factors.isHighAmount) score += 40;
    if (factors.velocityCount && factors.velocityCount >= SECURITY_CONFIG.TRANSACTION_LIMITS.VELOCITY_LIMIT) {
      score += 50;
    }
    
    return Math.min(score, 100);
  },
  
  getRiskLevel: (score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' => {
    if (score >= SECURITY_CONFIG.RISK_THRESHOLDS.CRITICAL) return 'CRITICAL';
    if (score >= SECURITY_CONFIG.RISK_THRESHOLDS.HIGH) return 'HIGH';
    if (score >= SECURITY_CONFIG.RISK_THRESHOLDS.MEDIUM) return 'MEDIUM';
    return 'LOW';
  },
  
  sanitizeInput: (input: string): string => {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .replace(/data:text\/html/gi, '')
      .trim()
      .slice(0, SECURITY_CONFIG.INPUT_VALIDATION.MAX_INPUT_LENGTH);
  },
  
  validatePhoneNumber: (phone: string): boolean => {
    return SECURITY_CONFIG.INPUT_VALIDATION.PHONE_PATTERN.test(phone);
  },
  
  validateEmail: (email: string): boolean => {
    return SECURITY_CONFIG.INPUT_VALIDATION.EMAIL_PATTERN.test(email);
  },
  
  validateUPI: (upi: string): boolean => {
    return SECURITY_CONFIG.INPUT_VALIDATION.UPI_PATTERN.test(upi);
  }
};