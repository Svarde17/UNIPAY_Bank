import { useState, useEffect, useCallback } from 'react';
import SecurityService from '../services/securityService';
import { DeviceFingerprint, FraudAlert, SecurityEvent } from '../types/security';

export const useSecurity = () => {
  const [isSessionValid, setIsSessionValid] = useState(true);
  const [sessionWarning, setSessionWarning] = useState(false);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([]);
  const [deviceFingerprint, setDeviceFingerprint] = useState<DeviceFingerprint | null>(null);
  
  const securityService = SecurityService.getInstance();

  // Initialize device fingerprinting
  useEffect(() => {
    const fingerprint = securityService.generateDeviceFingerprint();
    setDeviceFingerprint(fingerprint);
  }, []);

  // Session timeout warning (2 minutes before expiry)
  useEffect(() => {
    const warningTimer = setTimeout(() => {
      setSessionWarning(true);
    }, 13 * 60 * 1000); // 13 minutes (2 minutes before 15-minute timeout)

    const logoutTimer = setTimeout(() => {
      handleSessionExpiry();
    }, 15 * 60 * 1000); // 15 minutes

    return () => {
      clearTimeout(warningTimer);
      clearTimeout(logoutTimer);
    };
  }, []);

  const handleSessionExpiry = useCallback(() => {
    setIsSessionValid(false);
    localStorage.removeItem('authToken');
    window.location.href = '/login';
  }, []);

  const extendSession = useCallback(() => {
    setSessionWarning(false);
    // Reset timers by re-mounting the effect
    window.location.reload();
  }, []);

  const validateMPIN = useCallback(async (mpin: string): Promise<boolean> => {
    const userId = localStorage.getItem('userId');
    if (!userId) return false;

    try {
      return await securityService.verifyMPIN(userId, mpin);
    } catch (error) {
      console.error('MPIN validation error:', error);
      return false;
    }
  }, []);

  const setMPIN = useCallback(async (mpin: string): Promise<boolean> => {
    const userId = localStorage.getItem('userId');
    if (!userId) return false;

    return await securityService.setMPIN(userId, mpin);
  }, []);

  const analyzeTransactionRisk = useCallback((amount: number, merchantType: string): number => {
    const userId = localStorage.getItem('userId');
    if (!userId) return 100; // High risk if no user

    return securityService.analyzeTransaction(userId, amount, merchantType);
  }, []);

  const logSecurityEvent = useCallback((eventType: SecurityEvent['eventType'], details: Record<string, any>) => {
    const userId = localStorage.getItem('userId');
    if (!userId || !deviceFingerprint) return;

    const event: SecurityEvent = {
      id: Date.now().toString(),
      userId,
      eventType,
      timestamp: new Date(),
      deviceFingerprint,
      ipAddress: 'unknown',
      riskScore: 0,
      details
    };

    securityService.logSecurityEvent(event);
  }, [deviceFingerprint]);

  const sanitizeInput = useCallback((input: string): string => {
    return securityService.sanitizeInput(input);
  }, []);

  // Get fraud alerts for current user
  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (userId) {
      const alerts = securityService.getFraudAlerts(userId);
      setFraudAlerts(alerts.filter(a => !a.resolved));
    }
  }, []);

  return {
    isSessionValid,
    sessionWarning,
    fraudAlerts,
    deviceFingerprint,
    extendSession,
    validateMPIN,
    setMPIN,
    analyzeTransactionRisk,
    logSecurityEvent,
    sanitizeInput,
    handleSessionExpiry
  };
};

export default useSecurity;