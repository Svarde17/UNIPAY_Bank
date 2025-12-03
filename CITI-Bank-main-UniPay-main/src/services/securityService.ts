import { DeviceFingerprint, SecurityEvent, SessionData, MPINData, FraudAlert, SecurityConfig } from '../types/security';

class SecurityService {
  private static instance: SecurityService;
  private config: SecurityConfig = {
    sessionTimeout: 15 * 60 * 1000, // 15 minutes
    maxLoginAttempts: 3,
    lockoutDuration: 30 * 60 * 1000, // 30 minutes
    mpinLength: 6,
    transactionLimits: {
      dailyLimit: 100000,
      monthlyLimit: 500000,
      singleTransactionLimit: 50000,
      velocityLimit: 5 // 5 transactions per hour
    }
  };

  private sessions = new Map<string, SessionData>();
  private mpinData = new Map<string, MPINData>();
  private securityEvents: SecurityEvent[] = [];
  private fraudAlerts: FraudAlert[] = [];

  static getInstance(): SecurityService {
    if (!SecurityService.instance) {
      SecurityService.instance = new SecurityService();
    }
    return SecurityService.instance;
  }

  // Device Fingerprinting
  generateDeviceFingerprint(): DeviceFingerprint {
    return {
      userAgent: navigator.userAgent,
      screenResolution: `${screen.width}x${screen.height}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      deviceId: this.generateDeviceId()
    };
  }

  private generateDeviceId(): string {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Device fingerprint', 2, 2);
      return canvas.toDataURL().slice(-50);
    }
    return Math.random().toString(36).substring(2, 15);
  }

  // Session Management
  createSession(userId: string, deviceFingerprint: DeviceFingerprint): string {
    const sessionId = this.generateSessionId();
    const session: SessionData = {
      userId,
      deviceId: deviceFingerprint.deviceId,
      loginTime: new Date(),
      lastActivity: new Date(),
      ipAddress: 'unknown', // Would be set by backend
      isActive: true
    };
    
    this.sessions.set(sessionId, session);
    this.startSessionTimeout(sessionId);
    return sessionId;
  }

  validateSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session || !session.isActive) return false;
    
    const now = new Date();
    const timeSinceActivity = now.getTime() - session.lastActivity.getTime();
    
    if (timeSinceActivity > this.config.sessionTimeout) {
      this.invalidateSession(sessionId);
      return false;
    }
    
    session.lastActivity = now;
    return true;
  }

  invalidateSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.isActive = false;
      this.logSecurityEvent({
        id: this.generateId(),
        userId: session.userId,
        eventType: 'LOGOUT',
        timestamp: new Date(),
        deviceFingerprint: this.generateDeviceFingerprint(),
        ipAddress: session.ipAddress,
        riskScore: 0,
        details: { reason: 'session_timeout' }
      });
    }
  }

  private startSessionTimeout(sessionId: string): void {
    setTimeout(() => {
      if (this.sessions.has(sessionId)) {
        this.invalidateSession(sessionId);
      }
    }, this.config.sessionTimeout);
  }

  // MPIN Management
  async setMPIN(userId: string, mpin: string): Promise<boolean> {
    if (mpin.length !== this.config.mpinLength) return false;
    
    const hashedMPIN = await this.hashMPIN(mpin);
    this.mpinData.set(userId, {
      hashedMPIN,
      attempts: 0,
      lastChanged: new Date()
    });
    return true;
  }

  async verifyMPIN(userId: string, mpin: string): Promise<boolean> {
    const data = this.mpinData.get(userId);
    if (!data) return false;
    
    if (data.lockedUntil && new Date() < data.lockedUntil) {
      throw new Error('MPIN locked due to multiple failed attempts');
    }
    
    const hashedInput = await this.hashMPIN(mpin);
    if (hashedInput === data.hashedMPIN) {
      data.attempts = 0;
      return true;
    }
    
    data.attempts++;
    if (data.attempts >= this.config.maxLoginAttempts) {
      data.lockedUntil = new Date(Date.now() + this.config.lockoutDuration);
      this.createFraudAlert(userId, 'VELOCITY_CHECK', 'HIGH', 'Multiple failed MPIN attempts');
    }
    
    return false;
  }

  private async hashMPIN(mpin: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(mpin + 'unipay-salt');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Fraud Detection
  analyzeTransaction(userId: string, amount: number, merchantType: string): number {
    let riskScore = 0;
    
    // Check transaction limits
    const dailyTotal = this.getDailyTransactionTotal(userId);
    if (dailyTotal + amount > this.config.transactionLimits.dailyLimit) {
      riskScore += 30;
    }
    
    if (amount > this.config.transactionLimits.singleTransactionLimit) {
      riskScore += 40;
    }
    
    // Check velocity
    const recentTransactions = this.getRecentTransactions(userId, 60 * 60 * 1000); // 1 hour
    if (recentTransactions.length >= this.config.transactionLimits.velocityLimit) {
      riskScore += 50;
    }
    
    // Unusual amount detection
    const avgAmount = this.getAverageTransactionAmount(userId);
    if (amount > avgAmount * 3) {
      riskScore += 25;
    }
    
    return Math.min(riskScore, 100);
  }

  private getDailyTransactionTotal(userId: string): number {
    // Mock implementation - would query actual transaction data
    return Math.random() * 50000;
  }

  private getRecentTransactions(userId: string, timeWindow: number): any[] {
    // Mock implementation - would query actual transaction data
    return [];
  }

  private getAverageTransactionAmount(userId: string): number {
    // Mock implementation - would calculate from transaction history
    return 5000;
  }

  // Security Event Logging
  logSecurityEvent(event: SecurityEvent): void {
    this.securityEvents.push(event);
    
    // Auto-create fraud alerts for high-risk events
    if (event.riskScore > 70) {
      this.createFraudAlert(
        event.userId,
        'UNUSUAL_AMOUNT',
        event.riskScore > 90 ? 'CRITICAL' : 'HIGH',
        `High-risk security event detected: ${event.eventType}`
      );
    }
  }

  createFraudAlert(userId: string, alertType: FraudAlert['alertType'], severity: FraudAlert['severity'], message: string): void {
    const alert: FraudAlert = {
      id: this.generateId(),
      userId,
      alertType,
      severity,
      message,
      timestamp: new Date(),
      resolved: false
    };
    
    this.fraudAlerts.push(alert);
    
    // Trigger notification (would integrate with notification service)
    this.notifyUser(userId, alert);
  }

  private notifyUser(userId: string, alert: FraudAlert): void {
    // Mock notification - would integrate with actual notification service
    console.log(`Security Alert for user ${userId}: ${alert.message}`);
  }

  // Input Sanitization
  sanitizeInput(input: string): string {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  }

  // Utility methods
  private generateSessionId(): string {
    return crypto.getRandomValues(new Uint32Array(4)).join('-');
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Public getters for monitoring
  getActiveSessions(): SessionData[] {
    return Array.from(this.sessions.values()).filter(s => s.isActive);
  }

  getSecurityEvents(userId?: string): SecurityEvent[] {
    return userId 
      ? this.securityEvents.filter(e => e.userId === userId)
      : this.securityEvents;
  }

  getFraudAlerts(userId?: string): FraudAlert[] {
    return userId
      ? this.fraudAlerts.filter(a => a.userId === userId)
      : this.fraudAlerts;
  }
}

export default SecurityService;