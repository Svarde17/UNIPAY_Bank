export interface SecurityConfig {
  sessionTimeout: number;
  maxLoginAttempts: number;
  lockoutDuration: number;
  mpinLength: number;
  transactionLimits: TransactionLimits;
}

export interface TransactionLimits {
  dailyLimit: number;
  monthlyLimit: number;
  singleTransactionLimit: number;
  velocityLimit: number; // max transactions per hour
}

export interface DeviceFingerprint {
  userAgent: string;
  screenResolution: string;
  timezone: string;
  language: string;
  platform: string;
  cookieEnabled: boolean;
  deviceId: string;
}

export interface SecurityEvent {
  id: string;
  userId: string;
  eventType: 'LOGIN' | 'LOGOUT' | 'FAILED_LOGIN' | 'TRANSACTION' | 'SUSPICIOUS_ACTIVITY' | 'MPIN_CHANGE';
  timestamp: Date;
  deviceFingerprint: DeviceFingerprint;
  ipAddress: string;
  location?: string;
  riskScore: number;
  details: Record<string, any>;
}

export interface SessionData {
  userId: string;
  deviceId: string;
  loginTime: Date;
  lastActivity: Date;
  ipAddress: string;
  isActive: boolean;
}

export interface MPINData {
  hashedMPIN: string;
  attempts: number;
  lockedUntil?: Date;
  lastChanged: Date;
}

export interface FraudAlert {
  id: string;
  userId: string;
  alertType: 'UNUSUAL_AMOUNT' | 'VELOCITY_CHECK' | 'LOCATION_MISMATCH' | 'DEVICE_CHANGE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  timestamp: Date;
  resolved: boolean;
}