const express = require('express');
const router = express.Router();

// Simple security health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Security API is working',
    timestamp: new Date().toISOString(),
    endpoints: [
      'GET /api/security/health - This endpoint',
      'GET /api/security/dashboard - Security dashboard data',
      'GET /api/security/alerts - Security alerts',
      'POST /api/security/block-ip - Block IP address'
    ]
  });
});

// Mock security dashboard
router.get('/dashboard', (req, res) => {
  res.json({
    success: true,
    dashboard: {
      securityScore: 85,
      totalAlerts: 12,
      criticalAlerts: 2,
      highRiskUsers: 3,
      blockedIPs: 5,
      recentAlerts: [
        {
          id: '1',
          type: 'HIGH_RISK_TRANSACTION',
          severity: 'HIGH',
          message: 'High-value transaction detected',
          timestamp: new Date().toISOString()
        },
        {
          id: '2',
          type: 'NEW_DEVICE_LOGIN',
          severity: 'MEDIUM',
          message: 'Login from new device',
          timestamp: new Date().toISOString()
        }
      ],
      topThreats: [
        { type: 'HIGH_RISK_TRANSACTION', count: 8 },
        { type: 'NEW_DEVICE_LOGIN', count: 5 },
        { type: 'SUSPICIOUS_IP', count: 3 }
      ]
    }
  });
});

// Mock security alerts
router.get('/alerts', (req, res) => {
  const { limit = 20 } = req.query;
  
  const mockAlerts = [
    {
      id: '1',
      type: 'HIGH_RISK_TRANSACTION',
      severity: 'HIGH',
      message: 'Transaction amount exceeds normal pattern',
      timestamp: new Date().toISOString(),
      userId: 'user_123',
      ip: '192.168.1.100'
    },
    {
      id: '2',
      type: 'NEW_DEVICE_LOGIN',
      severity: 'MEDIUM',
      message: 'Login from unrecognized device',
      timestamp: new Date(Date.now() - 300000).toISOString(),
      userId: 'user_456',
      ip: '10.0.0.50'
    },
    {
      id: '3',
      type: 'MULTIPLE_FAILED_ATTEMPTS',
      severity: 'CRITICAL',
      message: 'Multiple failed login attempts detected',
      timestamp: new Date(Date.now() - 600000).toISOString(),
      ip: '203.0.113.1'
    }
  ];
  
  res.json({
    success: true,
    alerts: mockAlerts.slice(0, parseInt(limit)),
    totalCount: mockAlerts.length
  });
});

// Mock IP blocking
router.post('/block-ip', (req, res) => {
  const { ip, reason } = req.body;
  
  if (!ip) {
    return res.status(400).json({
      success: false,
      error: 'IP address is required'
    });
  }
  
  res.json({
    success: true,
    message: `IP ${ip} has been blocked`,
    reason: reason || 'Manual block',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;