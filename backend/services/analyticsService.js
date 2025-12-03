class AdvancedAnalyticsService {
  constructor() {
    this.metrics = new Map();
    this.realTimeData = new Map();
  }

  // Real-time transaction monitoring
  processTransaction(transaction) {
    const userId = transaction.userId;
    const timestamp = new Date(transaction.createdAt);
    const hour = timestamp.getHours();
    const day = timestamp.getDay();

    // Update real-time metrics
    this.updateRealTimeMetrics(transaction);
    
    // Update user behavior patterns
    this.updateUserBehavior(userId, transaction);
    
    // Update system-wide metrics
    this.updateSystemMetrics(transaction);

    return this.getRealTimeInsights(userId);
  }

  updateRealTimeMetrics(transaction) {
    const key = `realtime:${new Date().toISOString().slice(0, 13)}`; // Hour bucket
    
    if (!this.realTimeData.has(key)) {
      this.realTimeData.set(key, {
        totalTransactions: 0,
        totalAmount: 0,
        avgAmount: 0,
        categories: {},
        riskLevels: { LOW: 0, MEDIUM: 0, HIGH: 0 }
      });
    }

    const data = this.realTimeData.get(key);
    data.totalTransactions++;
    data.totalAmount += transaction.amount;
    data.avgAmount = data.totalAmount / data.totalTransactions;
    
    const category = transaction.category || 'Others';
    data.categories[category] = (data.categories[category] || 0) + 1;
    
    if (transaction.riskLevel) {
      data.riskLevels[transaction.riskLevel]++;
    }
  }

  updateUserBehavior(userId, transaction) {
    const key = `behavior:${userId}`;
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        transactionCount: 0,
        totalSpent: 0,
        avgTransactionAmount: 0,
        preferredCategories: {},
        timePatterns: Array(24).fill(0),
        dayPatterns: Array(7).fill(0),
        velocityScore: 0,
        riskProfile: 'LOW'
      });
    }

    const behavior = this.metrics.get(key);
    behavior.transactionCount++;
    behavior.totalSpent += transaction.amount;
    behavior.avgTransactionAmount = behavior.totalSpent / behavior.transactionCount;
    
    const category = transaction.category || 'Others';
    behavior.preferredCategories[category] = (behavior.preferredCategories[category] || 0) + 1;
    
    const hour = new Date(transaction.createdAt).getHours();
    const day = new Date(transaction.createdAt).getDay();
    behavior.timePatterns[hour]++;
    behavior.dayPatterns[day]++;
    
    // Calculate velocity score
    behavior.velocityScore = this.calculateVelocityScore(userId);
    
    // Update risk profile
    behavior.riskProfile = this.calculateRiskProfile(behavior);
  }

  updateSystemMetrics(transaction) {
    const key = 'system:metrics';
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        totalTransactions: 0,
        totalVolume: 0,
        avgTransactionSize: 0,
        peakHour: 0,
        peakDay: 0,
        fraudRate: 0,
        successRate: 0
      });
    }

    const metrics = this.metrics.get(key);
    metrics.totalTransactions++;
    metrics.totalVolume += transaction.amount;
    metrics.avgTransactionSize = metrics.totalVolume / metrics.totalTransactions;
    
    if (transaction.status === 'completed') {
      metrics.successRate = (metrics.successRate * (metrics.totalTransactions - 1) + 1) / metrics.totalTransactions;
    }
  }

  calculateVelocityScore(userId) {
    const behavior = this.metrics.get(`behavior:${userId}`);
    if (!behavior) return 0;
    
    const recentTransactions = behavior.transactionCount;
    const timeSpan = 24; // hours
    
    return Math.min(recentTransactions / timeSpan, 1);
  }

  calculateRiskProfile(behavior) {
    let riskScore = 0;
    
    // High velocity increases risk
    if (behavior.velocityScore > 0.8) riskScore += 0.3;
    
    // Unusual time patterns increase risk
    const nightTransactions = behavior.timePatterns.slice(0, 6).reduce((a, b) => a + b, 0);
    const totalTransactions = behavior.timePatterns.reduce((a, b) => a + b, 0);
    if (nightTransactions / totalTransactions > 0.3) riskScore += 0.2;
    
    // High average transaction amount increases risk
    if (behavior.avgTransactionAmount > 50000) riskScore += 0.3;
    
    if (riskScore > 0.6) return 'HIGH';
    if (riskScore > 0.3) return 'MEDIUM';
    return 'LOW';
  }

  getRealTimeInsights(userId) {
    const userBehavior = this.metrics.get(`behavior:${userId}`) || {};
    const systemMetrics = this.metrics.get('system:metrics') || {};
    
    return {
      user: {
        transactionCount: userBehavior.transactionCount || 0,
        totalSpent: userBehavior.totalSpent || 0,
        avgAmount: userBehavior.avgTransactionAmount || 0,
        riskProfile: userBehavior.riskProfile || 'LOW',
        velocityScore: userBehavior.velocityScore || 0
      },
      system: {
        totalTransactions: systemMetrics.totalTransactions || 0,
        totalVolume: systemMetrics.totalVolume || 0,
        avgTransactionSize: systemMetrics.avgTransactionSize || 0,
        successRate: systemMetrics.successRate || 0
      },
      insights: this.generateInsights(userBehavior, systemMetrics)
    };
  }

  generateInsights(userBehavior, systemMetrics) {
    const insights = [];
    
    if (userBehavior.velocityScore > 0.7) {
      insights.push({
        type: 'warning',
        message: 'High transaction velocity detected',
        recommendation: 'Monitor for unusual activity'
      });
    }
    
    if (userBehavior.avgTransactionAmount > (systemMetrics.avgTransactionSize * 2)) {
      insights.push({
        type: 'info',
        message: 'Above average transaction amounts',
        recommendation: 'Consider premium services'
      });
    }
    
    if (userBehavior.riskProfile === 'HIGH') {
      insights.push({
        type: 'alert',
        message: 'High risk profile detected',
        recommendation: 'Enhanced monitoring required'
      });
    }
    
    return insights;
  }

  getAdvancedAnalytics(userId, timeRange = '24h') {
    const userBehavior = this.metrics.get(`behavior:${userId}`) || {};
    
    return {
      spendingPatterns: {
        hourly: userBehavior.timePatterns || Array(24).fill(0),
        daily: userBehavior.dayPatterns || Array(7).fill(0),
        categories: userBehavior.preferredCategories || {}
      },
      riskAnalysis: {
        profile: userBehavior.riskProfile || 'LOW',
        velocityScore: userBehavior.velocityScore || 0,
        factors: this.getRiskFactors(userBehavior)
      },
      predictions: {
        nextTransactionTime: this.predictNextTransaction(userBehavior),
        spendingForecast: this.forecastSpending(userBehavior),
        riskTrend: this.predictRiskTrend(userBehavior)
      }
    };
  }

  getRiskFactors(behavior) {
    const factors = [];
    
    if (behavior.velocityScore > 0.7) factors.push('High transaction frequency');
    if (behavior.avgTransactionAmount > 25000) factors.push('Large transaction amounts');
    
    const nightActivity = behavior.timePatterns?.slice(0, 6).reduce((a, b) => a + b, 0) || 0;
    const totalActivity = behavior.timePatterns?.reduce((a, b) => a + b, 0) || 1;
    
    if (nightActivity / totalActivity > 0.2) factors.push('Unusual time patterns');
    
    return factors;
  }

  predictNextTransaction(behavior) {
    if (!behavior.timePatterns) return null;
    
    const peakHour = behavior.timePatterns.indexOf(Math.max(...behavior.timePatterns));
    return `Likely around ${peakHour}:00`;
  }

  forecastSpending(behavior) {
    if (!behavior.avgTransactionAmount) return null;
    
    const dailyForecast = behavior.avgTransactionAmount * (behavior.velocityScore * 24);
    return {
      daily: Math.round(dailyForecast),
      weekly: Math.round(dailyForecast * 7),
      monthly: Math.round(dailyForecast * 30)
    };
  }

  predictRiskTrend(behavior) {
    const currentRisk = behavior.riskProfile || 'LOW';
    const velocity = behavior.velocityScore || 0;
    
    if (velocity > 0.8) return 'INCREASING';
    if (velocity < 0.2) return 'DECREASING';
    return 'STABLE';
  }

  getSystemDashboard() {
    const systemMetrics = this.metrics.get('system:metrics') || {};
    const currentHour = new Date().toISOString().slice(0, 13);
    const realTimeData = this.realTimeData.get(`realtime:${currentHour}`) || {};
    
    return {
      overview: {
        totalTransactions: systemMetrics.totalTransactions || 0,
        totalVolume: systemMetrics.totalVolume || 0,
        successRate: ((systemMetrics.successRate || 0) * 100).toFixed(2) + '%',
        avgTransactionSize: systemMetrics.avgTransactionSize || 0
      },
      realTime: {
        currentHourTransactions: realTimeData.totalTransactions || 0,
        currentHourVolume: realTimeData.totalAmount || 0,
        riskDistribution: realTimeData.riskLevels || { LOW: 0, MEDIUM: 0, HIGH: 0 }
      },
      alerts: this.getSystemAlerts()
    };
  }

  getSystemAlerts() {
    const alerts = [];
    const systemMetrics = this.metrics.get('system:metrics') || {};
    
    if (systemMetrics.successRate < 0.95) {
      alerts.push({
        level: 'warning',
        message: 'Transaction success rate below 95%',
        value: ((systemMetrics.successRate || 0) * 100).toFixed(2) + '%'
      });
    }
    
    return alerts;
  }
}

module.exports = new AdvancedAnalyticsService();