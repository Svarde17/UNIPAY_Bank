const fs = require('fs').promises;
const path = require('path');

class SecurityLogger {
  constructor() {
    this.logDir = path.join(__dirname, '../logs');
    this.securityLogFile = path.join(this.logDir, 'security.log');
    this.auditLogFile = path.join(this.logDir, 'audit.log');
    this.fraudLogFile = path.join(this.logDir, 'fraud.log');
    
    this.initializeLogDirectory();
  }

  async initializeLogDirectory() {
    try {
      await fs.mkdir(this.logDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create log directory:', error);
    }
  }

  async logSecurityEvent(event) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'SECURITY',
      ...event
    };

    await this.writeToFile(this.securityLogFile, logEntry);
    
    // Also log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('🔒 Security Event:', logEntry);
    }
  }

  async logAuditEvent(event) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'AUDIT',
      ...event
    };

    await this.writeToFile(this.auditLogFile, logEntry);
  }

  async logFraudEvent(event) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'FRAUD',
      severity: event.severity || 'MEDIUM',
      ...event
    };

    await this.writeToFile(this.fraudLogFile, logEntry);
    
    // High severity fraud events should also go to security log
    if (event.severity === 'HIGH' || event.severity === 'CRITICAL') {
      await this.logSecurityEvent({
        eventType: 'FRAUD_DETECTED',
        ...event
      });
    }
  }

  async writeToFile(filePath, logEntry) {
    try {
      const logLine = JSON.stringify(logEntry) + '\n';
      await fs.appendFile(filePath, logLine);
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  // Security event types
  async logLogin(userId, deviceInfo, ipAddress, success = true) {
    await this.logSecurityEvent({
      eventType: success ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED',
      userId,
      deviceInfo,
      ipAddress,
      success
    });
  }

  async logLogout(userId, sessionId, reason = 'USER_INITIATED') {
    await this.logSecurityEvent({
      eventType: 'LOGOUT',
      userId,
      sessionId,
      reason
    });
  }

  async logMPINAttempt(userId, success = true, attemptsRemaining = null) {
    await this.logSecurityEvent({
      eventType: success ? 'MPIN_SUCCESS' : 'MPIN_FAILED',
      userId,
      success,
      attemptsRemaining
    });
  }

  async logTransaction(userId, transactionData, riskScore) {
    await this.logAuditEvent({
      eventType: 'TRANSACTION',
      userId,
      amount: transactionData.amount,
      recipient: transactionData.recipient,
      riskScore,
      transactionId: transactionData.id
    });

    // Log high-risk transactions as security events
    if (riskScore >= 70) {
      await this.logSecurityEvent({
        eventType: 'HIGH_RISK_TRANSACTION',
        userId,
        riskScore,
        transactionId: transactionData.id
      });
    }
  }

  async logAccountLockout(userId, reason, duration) {
    await this.logSecurityEvent({
      eventType: 'ACCOUNT_LOCKED',
      userId,
      reason,
      lockoutDuration: duration
    });
  }

  async logSuspiciousActivity(userId, activityType, details) {
    await this.logFraudEvent({
      eventType: 'SUSPICIOUS_ACTIVITY',
      userId,
      activityType,
      details,
      severity: 'MEDIUM'
    });
  }

  async logDeviceChange(userId, oldDevice, newDevice) {
    await this.logSecurityEvent({
      eventType: 'DEVICE_CHANGE',
      userId,
      oldDevice,
      newDevice
    });
  }

  async logLimitExceeded(userId, limitType, attemptedAmount, currentLimit) {
    await this.logFraudEvent({
      eventType: 'LIMIT_EXCEEDED',
      userId,
      limitType,
      attemptedAmount,
      currentLimit,
      severity: 'LOW'
    });
  }

  async logVelocityViolation(userId, transactionCount, timeWindow) {
    await this.logFraudEvent({
      eventType: 'VELOCITY_VIOLATION',
      userId,
      transactionCount,
      timeWindow,
      severity: 'HIGH'
    });
  }

  async logUnusualAmount(userId, amount, averageAmount, multiplier) {
    await this.logFraudEvent({
      eventType: 'UNUSUAL_AMOUNT',
      userId,
      amount,
      averageAmount,
      multiplier,
      severity: 'MEDIUM'
    });
  }

  async logSessionTimeout(userId, sessionId, lastActivity) {
    await this.logSecurityEvent({
      eventType: 'SESSION_TIMEOUT',
      userId,
      sessionId,
      lastActivity
    });
  }

  async logRateLimitExceeded(ipAddress, endpoint, attemptCount) {
    await this.logSecurityEvent({
      eventType: 'RATE_LIMIT_EXCEEDED',
      ipAddress,
      endpoint,
      attemptCount
    });
  }

  async logInputValidationFailure(userId, inputType, sanitizedInput) {
    await this.logSecurityEvent({
      eventType: 'INPUT_VALIDATION_FAILURE',
      userId,
      inputType,
      sanitizedInput: sanitizedInput.substring(0, 100) // Limit log size
    });
  }

  // Utility methods for log analysis
  async getSecurityEventsByUser(userId, startDate, endDate) {
    try {
      const logContent = await fs.readFile(this.securityLogFile, 'utf8');
      const events = logContent
        .split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line))
        .filter(event => {
          const eventDate = new Date(event.timestamp);
          return event.userId === userId &&
                 eventDate >= startDate &&
                 eventDate <= endDate;
        });
      
      return events;
    } catch (error) {
      console.error('Failed to read security events:', error);
      return [];
    }
  }

  async getFraudEventsByUser(userId, startDate, endDate) {
    try {
      const logContent = await fs.readFile(this.fraudLogFile, 'utf8');
      const events = logContent
        .split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line))
        .filter(event => {
          const eventDate = new Date(event.timestamp);
          return event.userId === userId &&
                 eventDate >= startDate &&
                 eventDate <= endDate;
        });
      
      return events;
    } catch (error) {
      console.error('Failed to read fraud events:', error);
      return [];
    }
  }

  async getHighRiskEvents(hours = 24) {
    try {
      const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
      const logContent = await fs.readFile(this.fraudLogFile, 'utf8');
      
      const highRiskEvents = logContent
        .split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line))
        .filter(event => {
          const eventDate = new Date(event.timestamp);
          return eventDate >= cutoffTime && 
                 (event.severity === 'HIGH' || event.severity === 'CRITICAL');
        });
      
      return highRiskEvents;
    } catch (error) {
      console.error('Failed to read high-risk events:', error);
      return [];
    }
  }

  // Log rotation (to prevent log files from growing too large)
  async rotateLogs() {
    const maxLogSize = 10 * 1024 * 1024; // 10MB
    const logFiles = [this.securityLogFile, this.auditLogFile, this.fraudLogFile];
    
    for (const logFile of logFiles) {
      try {
        const stats = await fs.stat(logFile);
        if (stats.size > maxLogSize) {
          const rotatedFile = `${logFile}.${Date.now()}`;
          await fs.rename(logFile, rotatedFile);
          console.log(`Rotated log file: ${logFile} -> ${rotatedFile}`);
        }
      } catch (error) {
        // File doesn't exist or other error, continue
      }
    }
  }
}

// Singleton instance
const securityLogger = new SecurityLogger();

// Rotate logs daily
setInterval(() => {
  securityLogger.rotateLogs();
}, 24 * 60 * 60 * 1000); // 24 hours

module.exports = securityLogger;