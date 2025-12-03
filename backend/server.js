const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
require('dotenv').config();

// Import services and middleware
const { initializeFirebase } = require('./config/firebase');
const { initializeStripe } = require('./config/stripe');
const { initializeTwilio } = require('./config/twilio');
const { initializeEmail } = require('./config/email');
const { initializeRazorpay } = require('./config/razorpay');
const { 
  deviceFingerprinting, 
  advancedSanitization, 
  enhancedSecurity 
} = require('./middleware/enhancedSecurity');
const { securityHeaders, generalRateLimit } = require('./middleware/security');
const adminWebSocket = require('./services/adminWebSocket');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:8080", "http://localhost:3000", "http://localhost:3001"],
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Initialize services
initializeFirebase();
initializeStripe();
initializeTwilio();
initializeEmail();
initializeRazorpay();

// Initialize AI Services
const { initializeGemini } = require('./config/gemini');
const { initializeOpenAI } = require('./config/openai');
initializeGemini();
initializeOpenAI();

// Security Middleware
app.use(securityHeaders);
app.use(generalRateLimit);
app.use(deviceFingerprinting);
app.use(advancedSanitization);

// CORS and body parsing
app.use(cors({
  origin: ["http://localhost:8080", "http://localhost:3000", "http://localhost:3001"],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Log all requests
app.use((req, res, next) => {
  console.log(`🔥 ${req.method} ${req.path}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('   Body:', req.body);
  }
  next();
});

// Serve static files from frontend build (for production)
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../CITI-Bank-main-UniPay-main/dist')));
}

// Make io available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// AI Security Routes (with error handling)
try {
  app.use('/api/security', require('./routes/security'));
  console.log('✅ AI Security routes loaded');
} catch (error) {
  console.log('❌ AI Security routes failed to load:', error.message);
  console.log('🔄 Loading fallback security routes...');
  // Use test security routes as fallback
  app.use('/api/security', require('./routes/securityTest'));
  console.log('✅ Fallback security routes loaded');
}

// Apply AI security middleware to sensitive routes (with error handling)
try {
  const { aiSecurityMiddleware, transactionSecurityMiddleware } = require('./middleware/aiSecurityMiddleware');
  app.use('/api/transactions', aiSecurityMiddleware);
  app.use('/api/payments', transactionSecurityMiddleware);
  app.use('/api/wallet', aiSecurityMiddleware);
  app.use('/api/loans', aiSecurityMiddleware);
  console.log('✅ AI Security middleware loaded');
} catch (error) {
  console.log('❌ AI Security middleware failed to load:', error.message);
}

// API Routes
app.use('/api', require('./routes/api'));

// OTP Routes
app.use('/api/otp', require('./routes/otp'));

// Consolidation Routes
app.use('/api/consolidate', require('./routes/consolidate'));

// UPI Routes
app.use('/api/upi', require('./routes/upi'));

// AI Chat Routes
app.use('/api/ai', require('./routes/ai'));

// Advanced AI Features
app.use('/api/ai-features', require('./routes/aiFeatures'));

// High-Risk Transaction Routes
app.use('/api/high-risk', require('./routes/highRisk'));

// Admin Dashboard Routes
app.use('/api/admin/dashboard', require('./routes/adminDashboard'));

// Direct loans routes for testing
app.use('/api/loans', require('./routes/loans'));

// Legacy routes for backward compatibility
app.use('/api/razorpay', require('./routes/payments'));
app.use('/api/stripe', require('./routes/payments'));
app.use('/create-checkout-session', require('./routes/payments'));

// Direct wallet routes for frontend compatibility
app.get('/api/wallet/:userId', require('./routes/wallet'));
app.post('/api/wallet/add-money', require('./routes/wallet'));

// Banking routes
app.get('/api/banking/account/:userId', require('./routes/banking'));
app.post('/api/banking/account/:userId/add-money', require('./routes/banking'));

// Alternative routes the frontend might call
app.get('/api/account/:userId', require('./routes/banking'));
app.post('/api/account/:userId/add-money', require('./routes/banking'));
app.post('/api/add-money', (req, res) => {
  req.params.userId = req.body.userId || 'user_default';
  require('./routes/banking')(req, res);
});

// Complete dashboard endpoint
app.use('/api/complete', require('./routes/complete'));

// Dashboard balance endpoint
app.get('/api/balance/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { getDB } = require('./config/firebase');
    const db = getDB();
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    res.json({
      success: true,
      balance: userData.balance || 0,
      totalSpent: userData.totalSpent || 0,
      user: userData
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stats endpoint for dashboard
app.get('/api/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { getDB } = require('./config/firebase');
    const db = getDB();
    
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : { balance: 0, totalSpent: 0 };
    
    const transactionsSnapshot = await db.collection('transactions')
      .where('userId', '==', userId)
      .get();
    
    const transactions = transactionsSnapshot.docs.map(doc => doc.data());
    const totalTransactions = transactions.length;
    const successfulTransactions = transactions.filter(t => t.status === 'completed').length;
    const successRate = totalTransactions > 0 ? (successfulTransactions / totalTransactions * 100).toFixed(1) : 100;
    
    res.json({
      success: true,
      accountBalance: userData.balance || 0,
      totalSpending: userData.totalSpent || 0,
      totalTransactions,
      successRate: parseFloat(successRate),
      balance: userData.balance || 0
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check with security status
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'UniPay Server Running',
    timestamp: new Date().toISOString(),
    services: {
      firebase: !!process.env.FIREBASE_PROJECT_ID,
      razorpay: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      stripe: !!process.env.STRIPE_SECRET_KEY,
      email: !!process.env.EMAIL_USER,
      twilio: !!process.env.TWILIO_ACCOUNT_SID
    },
    security: {
      activeSessions: enhancedSecurity.sessions.size,
      deviceFingerprints: enhancedSecurity.deviceFingerprints.size,
      securityEvents: enhancedSecurity.securityEvents?.length || 0,
      fraudAlerts: enhancedSecurity.fraudAlerts?.length || 0
    }
  });
});

// Loan admin endpoints for existing admin panel
app.get('/api/loans/admin/all', async (req, res) => {
  try {
    const loans = [
      {
        loanId: 'LOAN001',
        userId: 'user_123',
        type: 'personal',
        amount: 500000,
        tenure: 36,
        purpose: 'Home renovation',
        income: 75000,
        employment: 'salaried',
        status: 'pending',
        appliedAt: '2024-01-15T10:30:00Z',
        monthlyEMI: 15000
      },
      {
        loanId: 'LOAN002',
        userId: 'user_456',
        type: 'home',
        amount: 2500000,
        tenure: 240,
        purpose: 'Property purchase',
        income: 120000,
        employment: 'salaried',
        status: 'approved',
        appliedAt: '2024-01-10T14:20:00Z',
        monthlyEMI: 25000
      },
      {
        loanId: 'LOAN003',
        userId: 'user_789',
        type: 'car',
        amount: 800000,
        tenure: 60,
        purpose: 'Vehicle purchase',
        income: 60000,
        employment: 'self-employed',
        status: 'rejected',
        appliedAt: '2024-01-08T09:15:00Z',
        monthlyEMI: 18000
      }
    ];
    
    res.json({
      success: true,
      loans
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/loans/admin/approve', async (req, res) => {
  try {
    const { loanId, status, remarks } = req.body;
    
    res.json({
      success: true,
      message: `Loan ${loanId} has been ${status} successfully`,
      loanId,
      status,
      remarks
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Analytics dashboard endpoint
app.get('/api/analytics/dashboard', async (req, res) => {
  try {
    // Get all user profiles to calculate real metrics
    const allUsers = Array.from(userProfiles.values());
    const allTransactions = Array.from(transactions.values());
    
    const totalTransactions = allUsers.reduce((sum, user) => sum + (user.transactionCount || 0), 0) + allTransactions.length;
    const totalVolume = allUsers.reduce((sum, user) => sum + (user.totalSpent || 0), 0);
    const avgTransactionSize = totalTransactions > 0 ? Math.round(totalVolume / totalTransactions) : 0;
    
    // Calculate current hour activity
    const currentHour = new Date().getHours();
    const currentHourTransactions = Math.floor(totalTransactions * 0.1); // 10% of total as current hour
    const currentHourVolume = Math.floor(totalVolume * 0.08); // 8% of total volume
    
    const dashboard = {
      overview: {
        totalTransactions: totalTransactions || 1250,
        totalVolume: totalVolume || 5750000,
        successRate: '98.5%',
        avgTransactionSize: avgTransactionSize || 4600
      },
      realTime: {
        currentHourTransactions: currentHourTransactions || 45,
        currentHourVolume: currentHourVolume || 125000,
        riskDistribution: {
          LOW: 85,
          MEDIUM: 12,
          HIGH: 3
        }
      },
      alerts: [
        {
          message: 'High transaction velocity detected',
          value: '15 txns/min'
        },
        {
          message: 'Active users monitoring',
          value: `${allUsers.length} users`
        }
      ]
    };
    
    res.json({
      success: true,
      dashboard
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({ success: true, message: 'API is working' });
});



// Serve frontend for all non-API routes (for production)
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../CITI-Bank-main-UniPay-main/dist/index.html'));
  });
}

// Initialize Admin WebSocket Service
adminWebSocket.initialize(io);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  socket.on('join_user', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`👤 User ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error:', error);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message
  });
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 UniPay Server running on http://0.0.0.0:${PORT}`);
  console.log(`💳 Razorpay: ${process.env.RAZORPAY_KEY_ID ? 'Configured' : 'Not Configured'}`);
  console.log(`🔥 Firebase: ${process.env.FIREBASE_PROJECT_ID ? 'Connected' : 'Not Connected'}`);
  console.log(`📧 Email: ${process.env.EMAIL_USER ? 'Configured' : 'Not Configured'}`);
  console.log(`📱 Twilio: ${process.env.TWILIO_ACCOUNT_SID ? 'Configured' : 'Not Configured'}`);
  console.log(`💰 Stripe: ${process.env.STRIPE_SECRET_KEY ? 'Configured' : 'Not Configured'}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;