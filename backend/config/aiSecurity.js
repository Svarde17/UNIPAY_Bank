const { getGeminiResponse, isGeminiAvailable } = require('./gemini');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

class AISecurityEngine {
  constructor() {
    this.suspiciousPatterns = new Map();
    this.userBehaviorProfiles = new Map();
    this.securityAlerts = [];
    this.blockedIPs = new Set();
    this.deviceFingerprints = new Map();
  }

  // AI-Powered Fraud Detection
  async analyzeFraudRisk(transactionData, userProfile, deviceInfo) {
    try {
      if (!isGeminiAvailable()) {
        return this.fallbackFraudAnalysis(transactionData, userProfile);
      }

      const fraudPrompt = `Analyze this banking transaction for fraud risk:

TRANSACTION DATA:
- Amount: ₹${transactionData.amount}
- Type: ${transactionData.type}
- Time: ${transactionData.timestamp}
- Location: ${transactionData.location || 'Unknown'}
- Device: ${deviceInfo.device || 'Unknown'}
- IP: ${deviceInfo.ip}

USER PROFILE:
- Average Transaction: ₹${userProfile.avgTransaction || 0}
- Transaction Count: ${userProfile.transactionCount || 0}
- Account Age: ${userProfile.accountAge || 0} days
- Last Login: ${userProfile.lastLogin || 'Unknown'}
- Usual Locations: ${userProfile.usualLocations || 'Unknown'}

RISK FACTORS TO ANALYZE:
1. Amount anomaly (vs user's pattern)
2. Time anomaly (unusual hours)
3. Location anomaly (new/suspicious location)
4. Device anomaly (new/unrecognized device)
5. Velocity anomaly (too many transactions)
6. Behavioral anomaly (unusual pattern)

Provide:
- Risk Score (0-100)
- Risk Level (LOW/MEDIUM/HIGH/CRITICAL)
- Specific concerns
- Recommended actions

Format: RISK_SCORE: [number] | RISK_LEVEL: [level] | CONCERNS: [list] | ACTION: [recommendation]`;

      const aiAnalysis = await getGeminiResponse(fraudPrompt, '', []);
      return this.parseAIFraudResponse(aiAnalysis);

    } catch (error) {
      console.error('AI Fraud Analysis Error:', error);
      return this.fallbackFraudAnalysis(transactionData, userProfile);
    }
  }

  // Parse AI fraud response
  parseAIFraudResponse(aiResponse) {
    try {
      const riskScoreMatch = aiResponse.match(/RISK_SCORE:\s*(\d+)/i);
      const riskLevelMatch = aiResponse.match(/RISK_LEVEL:\s*(LOW|MEDIUM|HIGH|CRITICAL)/i);
      const concernsMatch = aiResponse.match(/CONCERNS:\s*([^|]+)/i);
      const actionMatch = aiResponse.match(/ACTION:\s*([^|]+)/i);

      return {
        riskScore: riskScoreMatch ? parseInt(riskScoreMatch[1]) : 25,
        riskLevel: riskLevelMatch ? riskLevelMatch[1] : 'MEDIUM',
        concerns: concernsMatch ? concernsMatch[1].trim() : 'Standard transaction analysis',
        recommendedAction: actionMatch ? actionMatch[1].trim() : 'Monitor transaction',
        aiAnalysis: aiResponse
      };
    } catch (error) {
      return {
        riskScore: 30,
        riskLevel: 'MEDIUM',
        concerns: 'AI analysis parsing error',
        recommendedAction: 'Manual review required',
        aiAnalysis: aiResponse
      };
    }
  }

  // Fallback fraud analysis
  fallbackFraudAnalysis(transactionData, userProfile) {
    let riskScore = 0;
    const concerns = [];

    // Amount analysis
    if (transactionData.amount > (userProfile.avgTransaction * 5)) {
      riskScore += 30;
      concerns.push('Unusually high amount');
    }

    // Time analysis
    const hour = new Date(transactionData.timestamp).getHours();
    if (hour < 6 || hour > 23) {
      riskScore += 20;
      concerns.push('Unusual transaction time');
    }

    // Velocity analysis
    if (userProfile.recentTransactionCount > 10) {
      riskScore += 25;
      concerns.push('High transaction velocity');
    }

    const riskLevel = riskScore > 70 ? 'CRITICAL' : riskScore > 50 ? 'HIGH' : riskScore > 30 ? 'MEDIUM' : 'LOW';

    return {
      riskScore,
      riskLevel,
      concerns: concerns.join(', ') || 'No major concerns',
      recommendedAction: riskScore > 70 ? 'Block transaction' : riskScore > 50 ? 'Require additional verification' : 'Allow transaction',
      aiAnalysis: 'Fallback analysis used'
    };
  }

  // Device Fingerprinting
  generateDeviceFingerprint(req) {
    const ua = new UAParser(req.headers['user-agent']);
    const ip = req.ip || req.connection.remoteAddress;
    const geo = geoip.lookup(ip);

    return {
      id: this.hashString(`${ua.getBrowser().name}-${ua.getOS().name}-${ip}`),
      browser: ua.getBrowser(),
      os: ua.getOS(),
      device: ua.getDevice(),
      ip: ip,
      location: geo ? `${geo.city}, ${geo.country}` : 'Unknown',
      timezone: req.headers['timezone'] || 'Unknown',
      language: req.headers['accept-language'] || 'Unknown',
      timestamp: new Date().toISOString()
    };
  }

  // Behavioral Analysis
  async analyzeBehavior(userId, action, deviceFingerprint) {
    const userBehavior = this.userBehaviorProfiles.get(userId) || {
      actions: [],
      devices: new Set(),
      locations: new Set(),
      timePatterns: {},
      riskScore: 0
    };

    // Add current action
    userBehavior.actions.push({
      action,
      timestamp: new Date().toISOString(),
      device: deviceFingerprint.id,
      location: deviceFingerprint.location
    });

    // Keep only last 100 actions
    if (userBehavior.actions.length > 100) {
      userBehavior.actions = userBehavior.actions.slice(-100);
    }

    // Update patterns
    userBehavior.devices.add(deviceFingerprint.id);
    userBehavior.locations.add(deviceFingerprint.location);

    // Analyze for anomalies
    const anomalies = this.detectBehavioralAnomalies(userBehavior, action, deviceFingerprint);

    // Update risk score
    userBehavior.riskScore = this.calculateBehaviorRiskScore(anomalies);

    this.userBehaviorProfiles.set(userId, userBehavior);

    return {
      riskScore: userBehavior.riskScore,
      anomalies,
      isNewDevice: !userBehavior.devices.has(deviceFingerprint.id),
      isNewLocation: !userBehavior.locations.has(deviceFingerprint.location)
    };
  }

  // Detect behavioral anomalies
  detectBehavioralAnomalies(userBehavior, currentAction, deviceFingerprint) {
    const anomalies = [];

    // New device detection
    if (!userBehavior.devices.has(deviceFingerprint.id)) {
      anomalies.push('NEW_DEVICE');
    }

    // New location detection
    if (!userBehavior.locations.has(deviceFingerprint.location)) {
      anomalies.push('NEW_LOCATION');
    }

    // Unusual time pattern
    const currentHour = new Date().getHours();
    const recentActions = userBehavior.actions.slice(-20);
    const usualHours = recentActions.map(a => new Date(a.timestamp).getHours());
    const isUnusualTime = usualHours.length > 5 && !usualHours.includes(currentHour);
    
    if (isUnusualTime) {
      anomalies.push('UNUSUAL_TIME');
    }

    // High velocity
    const recentActionsCount = userBehavior.actions.filter(
      a => Date.now() - new Date(a.timestamp).getTime() < 300000 // 5 minutes
    ).length;

    if (recentActionsCount > 10) {
      anomalies.push('HIGH_VELOCITY');
    }

    return anomalies;
  }

  // Calculate behavior risk score
  calculateBehaviorRiskScore(anomalies) {
    let score = 0;
    
    anomalies.forEach(anomaly => {
      switch (anomaly) {
        case 'NEW_DEVICE': score += 30; break;
        case 'NEW_LOCATION': score += 25; break;
        case 'UNUSUAL_TIME': score += 15; break;
        case 'HIGH_VELOCITY': score += 40; break;
        default: score += 10;
      }
    });

    return Math.min(score, 100);
  }

  // Real-time threat detection
  async detectThreats(req, userId) {
    const deviceFingerprint = this.generateDeviceFingerprint(req);
    const behaviorAnalysis = await this.analyzeBehavior(userId, req.path, deviceFingerprint);
    
    const threats = [];

    // Check for blocked IPs
    if (this.blockedIPs.has(deviceFingerprint.ip)) {
      threats.push({
        type: 'BLOCKED_IP',
        severity: 'CRITICAL',
        message: 'Request from blocked IP address'
      });
    }

    // Check for suspicious patterns
    if (behaviorAnalysis.riskScore > 70) {
      threats.push({
        type: 'HIGH_RISK_BEHAVIOR',
        severity: 'HIGH',
        message: 'Suspicious user behavior detected'
      });
    }

    // Check for new device from new location
    if (behaviorAnalysis.isNewDevice && behaviorAnalysis.isNewLocation) {
      threats.push({
        type: 'NEW_DEVICE_LOCATION',
        severity: 'MEDIUM',
        message: 'New device from new location'
      });
    }

    return {
      threats,
      deviceFingerprint,
      behaviorAnalysis,
      overallRisk: Math.max(behaviorAnalysis.riskScore, threats.length * 20)
    };
  }

  // Hash function for device fingerprinting
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  // Add security alert
  addSecurityAlert(alert) {
    this.securityAlerts.push({
      ...alert,
      id: Date.now().toString(),
      timestamp: new Date().toISOString()
    });

    // Keep only last 1000 alerts
    if (this.securityAlerts.length > 1000) {
      this.securityAlerts = this.securityAlerts.slice(-1000);
    }
  }

  // Get security dashboard data
  getSecurityDashboard() {
    const recentAlerts = this.securityAlerts.slice(-50);
    const criticalAlerts = recentAlerts.filter(a => a.severity === 'CRITICAL');
    const highRiskUsers = Array.from(this.userBehaviorProfiles.entries())
      .filter(([_, profile]) => profile.riskScore > 50)
      .map(([userId, profile]) => ({ userId, riskScore: profile.riskScore }));

    return {
      totalAlerts: this.securityAlerts.length,
      criticalAlerts: criticalAlerts.length,
      highRiskUsers: highRiskUsers.length,
      blockedIPs: this.blockedIPs.size,
      recentAlerts: recentAlerts.slice(-10),
      topThreats: this.getTopThreats(),
      securityScore: this.calculateOverallSecurityScore()
    };
  }

  // Get top threats
  getTopThreats() {
    const threatCounts = {};
    this.securityAlerts.forEach(alert => {
      threatCounts[alert.type] = (threatCounts[alert.type] || 0) + 1;
    });

    return Object.entries(threatCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }));
  }

  // Calculate overall security score
  calculateOverallSecurityScore() {
    const criticalAlerts = this.securityAlerts.filter(a => a.severity === 'CRITICAL').length;
    const highAlerts = this.securityAlerts.filter(a => a.severity === 'HIGH').length;
    const mediumAlerts = this.securityAlerts.filter(a => a.severity === 'MEDIUM').length;

    const threatScore = (criticalAlerts * 10) + (highAlerts * 5) + (mediumAlerts * 2);
    const securityScore = Math.max(0, 100 - threatScore);

    return securityScore;
  }
}

// Create global security engine instance
const aiSecurityEngine = new AISecurityEngine();

module.exports = {
  aiSecurityEngine,
  AISecurityEngine
};