class AdminWebSocketService {
  constructor() {
    this.io = null;
    this.connectedAdmins = new Set();
    this.realTimeData = {
      transactions: [],
      alerts: [],
      stats: {}
    };
  }

  initialize(io) {
    this.io = io;
    this.setupAdminNamespace();
    this.startRealTimeUpdates();
  }

  setupAdminNamespace() {
    if (!this.io) return;

    const adminNamespace = this.io.of('/admin');
    
    adminNamespace.on('connection', (socket) => {
      console.log('🔧 Admin connected:', socket.id);
      this.connectedAdmins.add(socket.id);

      // Send initial data to newly connected admin
      socket.emit('initial_data', {
        stats: this.realTimeData.stats,
        recentTransactions: this.realTimeData.transactions.slice(-10),
        activeAlerts: this.realTimeData.alerts.filter(alert => alert.status === 'active')
      });

      // Handle admin actions
      socket.on('approve_transaction', (data) => {
        this.handleTransactionAction(data.transactionId, 'approved', socket.id);
      });

      socket.on('block_transaction', (data) => {
        this.handleTransactionAction(data.transactionId, 'blocked', socket.id);
      });

      socket.on('request_user_details', (data) => {
        this.sendUserDetails(socket, data.userId);
      });

      socket.on('disconnect', () => {
        console.log('🔧 Admin disconnected:', socket.id);
        this.connectedAdmins.delete(socket.id);
      });
    });
  }

  startRealTimeUpdates() {
    // Update stats every 30 seconds
    setInterval(() => {
      this.updateRealTimeStats();
    }, 30000);

    // Simulate transaction monitoring every 10 seconds
    setInterval(() => {
      this.simulateTransactionMonitoring();
    }, 10000);

    // Generate periodic insights every 5 minutes
    setInterval(() => {
      this.generatePeriodicInsights();
    }, 300000);
  }

  updateRealTimeStats() {
    const stats = {
      totalTransactions: Math.floor(Math.random() * 1000) + 500,
      totalVolume: Math.floor(Math.random() * 10000000) + 5000000,
      successRate: 95 + Math.random() * 4,
      avgTransaction: Math.floor(Math.random() * 5000) + 2000,
      currentHourTransactions: Math.floor(Math.random() * 50) + 10,
      currentHourVolume: Math.floor(Math.random() * 500000) + 100000,
      timestamp: new Date().toISOString()
    };

    this.realTimeData.stats = stats;
    this.broadcastToAdmins('stats_update', stats);
  }

  simulateTransactionMonitoring() {
    // Simulate new high-risk transaction detection
    if (Math.random() > 0.7) { // 30% chance of new high-risk transaction
      const transaction = {
        id: `tx_${Date.now()}`,
        amount: Math.floor(Math.random() * 100000) + 10000,
        recipient: `${Math.floor(Math.random() * 9000000000) + 1000000000}@upi`,
        riskScore: 0.6 + Math.random() * 0.4,
        status: 'pending',
        timestamp: new Date().toISOString(),
        riskFactors: this.generateRandomRiskFactors(),
        userId: `user_${Math.floor(Math.random() * 1000000)}`
      };

      this.realTimeData.transactions.push(transaction);
      
      // Keep only last 100 transactions
      if (this.realTimeData.transactions.length > 100) {
        this.realTimeData.transactions = this.realTimeData.transactions.slice(-100);
      }

      this.broadcastToAdmins('new_high_risk_transaction', transaction);
      
      // Create alert if risk score is very high
      if (transaction.riskScore > 0.8) {
        this.createAlert({
          type: 'high_risk_transaction',
          severity: 'critical',
          message: `Critical risk transaction detected: ₹${transaction.amount.toLocaleString()}`,
          transactionId: transaction.id,
          timestamp: new Date().toISOString()
        });
      }
    }
  }

  generateRandomRiskFactors() {
    const factors = [
      'Unusual amount',
      'High velocity',
      'New recipient',
      'Off-hours transaction',
      'Unusual location',
      'New device',
      'Multiple failed attempts',
      'Suspicious pattern'
    ];
    
    const numFactors = Math.floor(Math.random() * 3) + 1;
    const selectedFactors = [];
    
    for (let i = 0; i < numFactors; i++) {
      const randomFactor = factors[Math.floor(Math.random() * factors.length)];
      if (!selectedFactors.includes(randomFactor)) {
        selectedFactors.push(randomFactor);
      }
    }
    
    return selectedFactors;
  }

  createAlert(alertData) {
    const alert = {
      id: `alert_${Date.now()}`,
      ...alertData,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    this.realTimeData.alerts.push(alert);
    this.broadcastToAdmins('new_alert', alert);
  }

  handleTransactionAction(transactionId, action, adminId) {
    console.log(`Admin ${adminId} ${action} transaction ${transactionId}`);
    
    // Update transaction status
    const transaction = this.realTimeData.transactions.find(tx => tx.id === transactionId);
    if (transaction) {
      transaction.status = action;
      transaction.actionTakenBy = adminId;
      transaction.actionTakenAt = new Date().toISOString();
    }

    // Broadcast the action to all admins
    this.broadcastToAdmins('transaction_action_taken', {
      transactionId,
      action,
      adminId,
      timestamp: new Date().toISOString()
    });
  }

  sendUserDetails(socket, userId) {
    // Simulate user details lookup
    const userDetails = {
      userId,
      name: `User ${userId.slice(-4)}`,
      accountCreated: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      totalTransactions: Math.floor(Math.random() * 100) + 10,
      totalVolume: Math.floor(Math.random() * 1000000) + 50000,
      riskScore: Math.random(),
      lastLogin: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      verificationStatus: Math.random() > 0.3 ? 'verified' : 'pending',
      deviceCount: Math.floor(Math.random() * 5) + 1
    };

    socket.emit('user_details', userDetails);
  }

  generatePeriodicInsights() {
    const insights = {
      fraudPrevented: {
        count: Math.floor(Math.random() * 20) + 5,
        amount: Math.floor(Math.random() * 500000) + 100000
      },
      topRiskFactors: [
        { factor: 'Unusual amount', count: Math.floor(Math.random() * 20) + 5 },
        { factor: 'High velocity', count: Math.floor(Math.random() * 15) + 3 },
        { factor: 'New recipient', count: Math.floor(Math.random() * 10) + 2 }
      ],
      riskTrends: {
        direction: Math.random() > 0.5 ? 'increasing' : 'decreasing',
        percentage: Math.floor(Math.random() * 20) + 5
      },
      recommendations: [
        'Monitor high-value transactions more closely',
        'Implement additional verification for new users',
        'Review merchant transaction patterns'
      ],
      timestamp: new Date().toISOString()
    };

    this.broadcastToAdmins('ai_insights', insights);
  }

  broadcastToAdmins(event, data) {
    if (!this.io) return;
    
    const adminNamespace = this.io.of('/admin');
    adminNamespace.emit(event, data);
    
    console.log(`📡 Broadcasted ${event} to ${this.connectedAdmins.size} admins`);
  }

  // Public methods for external services to trigger events
  notifyHighRiskTransaction(transaction) {
    this.realTimeData.transactions.push(transaction);
    this.broadcastToAdmins('new_high_risk_transaction', transaction);
  }

  notifyFraudAlert(alert) {
    this.createAlert(alert);
  }

  updateSystemStats(stats) {
    this.realTimeData.stats = { ...this.realTimeData.stats, ...stats };
    this.broadcastToAdmins('stats_update', this.realTimeData.stats);
  }
}

module.exports = new AdminWebSocketService();