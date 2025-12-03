const express = require('express');
const router = express.Router();
const { aiSecurityEngine } = require('../config/aiSecurity');
const { aiSecurityMiddleware, transactionSecurityMiddleware } = require('../middleware/aiSecurityMiddleware');

// Security Dashboard
router.get('/dashboard', aiSecurityMiddleware, async (req, res) => {
  try {
    const dashboardData = aiSecurityEngine.getSecurityDashboard();
    
    res.json({
      success: true,
      dashboard: dashboardData,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Security Dashboard Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to fetch security dashboard'
    });
  }
});

// Real-time Security Alerts
router.get('/alerts', aiSecurityMiddleware, async (req, res) => {
  try {
    const { limit = 50, severity } = req.query;
    
    let alerts = aiSecurityEngine.securityAlerts.slice(-parseInt(limit));
    
    if (severity) {
      alerts = alerts.filter(alert => alert.severity === severity.toUpperCase());
    }
    
    res.json({
      success: true,
      alerts: alerts.reverse(), // Most recent first
      totalCount: aiSecurityEngine.securityAlerts.length
    });
  } catch (error) {
    console.error('Security Alerts Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to fetch security alerts'
    });
  }
});

// Fraud Risk Analysis
router.post('/analyze-fraud', aiSecurityMiddleware, transactionSecurityMiddleware, async (req, res) => {
  try {
    const fraudAnalysis = req.fraudAnalysis;
    
    if (!fraudAnalysis) {
      return res.status(400).json({
        success: false,
        error: 'Fraud analysis not available'
      });
    }
    
    res.json({
      success: true,
      fraudAnalysis: fraudAnalysis,
      securityRecommendation: getSecurityRecommendation(fraudAnalysis.riskLevel),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Fraud Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to perform fraud analysis'
    });
  }
});

// User Behavior Analysis
router.get('/behavior/:userId', aiSecurityMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const userBehavior = aiSecurityEngine.userBehaviorProfiles.get(userId);
    
    if (!userBehavior) {
      return res.json({
        success: true,
        behavior: {
          riskScore: 0,
          actions: [],
          devices: 0,
          locations: 0,
          message: 'No behavior data available'
        }
      });
    }
    
    res.json({
      success: true,
      behavior: {
        riskScore: userBehavior.riskScore,
        totalActions: userBehavior.actions.length,
        uniqueDevices: userBehavior.devices.size,
        uniqueLocations: userBehavior.locations.size,
        recentActions: userBehavior.actions.slice(-10),
        riskLevel: getRiskLevel(userBehavior.riskScore)
      }
    });
  } catch (error) {
    console.error('Behavior Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to fetch behavior analysis'
    });
  }
});

// Device Management
router.get('/devices/:userId', aiSecurityMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const userBehavior = aiSecurityEngine.userBehaviorProfiles.get(userId);
    
    if (!userBehavior) {
      return res.json({
        success: true,
        devices: [],
        message: 'No device data available'
      });
    }
    
    // Get device details from fingerprints
    const deviceDetails = Array.from(userBehavior.devices).map(deviceId => {
      const fingerprint = aiSecurityEngine.deviceFingerprints.get(deviceId);
      return fingerprint || { id: deviceId, status: 'Unknown' };
    });
    
    res.json({
      success: true,
      devices: deviceDetails,
      totalDevices: deviceDetails.length
    });
  } catch (error) {
    console.error('Device Management Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to fetch device information'
    });
  }
});

// Block/Unblock IP
router.post('/block-ip', aiSecurityMiddleware, async (req, res) => {
  try {
    const { ip, reason } = req.body;
    
    if (!ip) {
      return res.status(400).json({
        success: false,
        error: 'IP address is required'
      });
    }
    
    aiSecurityEngine.blockedIPs.add(ip);
    
    aiSecurityEngine.addSecurityAlert({
      type: 'IP_BLOCKED',
      severity: 'HIGH',
      message: `IP ${ip} blocked. Reason: ${reason || 'Manual block'}`,
      ip: ip,
      adminAction: true
    });
    
    res.json({
      success: true,
      message: `IP ${ip} has been blocked`,
      blockedIPs: aiSecurityEngine.blockedIPs.size
    });
  } catch (error) {
    console.error('Block IP Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to block IP address'
    });
  }
});

router.post('/unblock-ip', aiSecurityMiddleware, async (req, res) => {
  try {
    const { ip } = req.body;
    
    if (!ip) {
      return res.status(400).json({
        success: false,
        error: 'IP address is required'
      });
    }
    
    aiSecurityEngine.blockedIPs.delete(ip);
    
    aiSecurityEngine.addSecurityAlert({
      type: 'IP_UNBLOCKED',
      severity: 'MEDIUM',
      message: `IP ${ip} unblocked`,
      ip: ip,
      adminAction: true
    });
    
    res.json({
      success: true,
      message: `IP ${ip} has been unblocked`,
      blockedIPs: aiSecurityEngine.blockedIPs.size
    });
  } catch (error) {
    console.error('Unblock IP Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to unblock IP address'
    });
  }
});

// Security Health Check
router.get('/health', async (req, res) => {
  try {
    const dashboard = aiSecurityEngine.getSecurityDashboard();
    
    res.json({
      success: true,
      securityHealth: {
        overallScore: dashboard.securityScore,
        status: dashboard.securityScore > 80 ? 'EXCELLENT' : 
                dashboard.securityScore > 60 ? 'GOOD' : 
                dashboard.securityScore > 40 ? 'FAIR' : 'POOR',
        criticalAlerts: dashboard.criticalAlerts,
        highRiskUsers: dashboard.highRiskUsers,
        blockedIPs: dashboard.blockedIPs,
        aiSecurityEnabled: true,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Security Health Check Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to perform security health check'
    });
  }
});

// Helper functions
function getSecurityRecommendation(riskLevel) {
  switch (riskLevel) {
    case 'CRITICAL':
      return 'Block transaction immediately and freeze account';
    case 'HIGH':
      return 'Require manual review and additional verification';
    case 'MEDIUM':
      return 'Monitor closely and consider additional verification';
    case 'LOW':
      return 'Allow transaction with standard monitoring';
    default:
      return 'Standard security protocols apply';
  }
}

function getRiskLevel(riskScore) {
  if (riskScore > 80) return 'CRITICAL';
  if (riskScore > 60) return 'HIGH';
  if (riskScore > 40) return 'MEDIUM';
  return 'LOW';
}

module.exports = router;