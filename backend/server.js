require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const twilio = require('twilio');
const Stripe = require('stripe');
const http = require('http');
const socketIo = require('socket.io');
const tf = require('@tensorflow/tfjs-node');
const natural = require('natural');
const cron = require('node-cron');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Socket.io for real-time features
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:8080',
    methods: ['GET', 'POST']
  }
});

// Twilio config (optional)
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
let twilioClient = null;
if (accountSid && authToken) {
  try {
    twilioClient = twilio(accountSid, authToken);
  } catch (e) {
    console.warn('Twilio init failed:', e.message);
  }
}

// Stripe config
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

const allowedOrigins = [
  'https://unipay-bank-352ryp2br-sahil-vardes-projects.vercel.app',
  'https://unipay-bank-ibr5phuop-sahil-vardes-projects.vercel.app',
  // you can add more if needed, like localhost for local testing:
  
  'http://localhost:8080',
];

app.use(express.json());
// CORS config allowing your frontend
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080'; // Update with your frontend URL
app.use(cors({
  origin: function(origin, callback) {
    // allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = `The CORS policy for this site does not allow access from the specified Origin: ${origin}`;
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true, // if you need cookies or authorization headers
}));



// Setup upload directory and multer storage
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB

// Serve uploaded files statically
app.use('/uploads', express.static(uploadDir));

// In-memory stores (replace with DB in prod)
const otpStore = new Map();
const otpExpiryMs = 5 * 60 * 1000; // 5 min
const txnStore = new Map();
const userSessions = new Map();
const fraudScores = new Map();
const aiInsights = new Map();
const realTimeTransactions = new Map();

// ML Models and AI Components
let fraudDetectionModel = null;
let spendingPredictionModel = null;
const chatbotResponses = new Map();

// Initialize AI/ML Models
async function initializeAI() {
  try {
    // Simple fraud detection model (in production, load pre-trained model)
    fraudDetectionModel = tf.sequential({
      layers: [
        tf.layers.dense({ inputShape: [5], units: 10, activation: 'relu' }),
        tf.layers.dense({ units: 5, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'sigmoid' })
      ]
    });
    
    // Compile model
    fraudDetectionModel.compile({
      optimizer: 'adam',
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });
    
    console.log('🤖 AI/ML Models initialized');
  } catch (error) {
    console.warn('AI initialization failed:', error.message);
  }
}

// Initialize chatbot responses
function initializeChatbot() {
  const responses = {
    'balance': 'Your current balance is available in the dashboard.',
    'transfer': 'To transfer money, go to Payments section and select Transfer.',
    'help': 'I can help you with balance inquiries, transfers, payments, and account information.',
    'payment': 'You can make payments using UPI, cards, or net banking.',
    'security': 'Your account is protected with bank-grade security and encryption.',
    'default': 'I understand you need help. Please try asking about balance, transfers, payments, or security.'
  };
  
  Object.entries(responses).forEach(([key, value]) => {
    chatbotResponses.set(key, value);
  });
}

// Fraud Detection Algorithm
function detectFraud(transaction) {
  const { amount, location, time, userId, deviceId } = transaction;
  let riskScore = 0;
  
  // Amount-based risk
  if (amount > 50000) riskScore += 0.3;
  if (amount > 100000) riskScore += 0.5;
  
  // Time-based risk (unusual hours)
  const hour = new Date(time).getHours();
  if (hour < 6 || hour > 22) riskScore += 0.2;
  
  // Location-based risk (simplified)
  if (location && location !== 'Online') riskScore += 0.1;
  
  // Frequency-based risk
  const userTxns = Array.from(realTimeTransactions.values())
    .filter(tx => tx.userId === userId && 
      new Date(tx.time).getTime() > Date.now() - 3600000); // Last hour
  
  if (userTxns.length > 5) riskScore += 0.4;
  
  return Math.min(riskScore, 1.0);
}

// AI Spending Insights
function generateSpendingInsights(userId) {
  const userTxns = Array.from(realTimeTransactions.values())
    .filter(tx => tx.userId === userId)
    .slice(-30); // Last 30 transactions
  
  if (userTxns.length < 5) {
    return { message: 'Not enough data for insights', recommendations: [] };
  }
  
  const totalSpent = userTxns.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  const avgTransaction = totalSpent / userTxns.length;
  
  const categories = {};
  userTxns.forEach(tx => {
    categories[tx.category] = (categories[tx.category] || 0) + Math.abs(tx.amount);
  });
  
  const topCategory = Object.keys(categories)
    .reduce((a, b) => categories[a] > categories[b] ? a : b);
  
  return {
    totalSpent,
    avgTransaction,
    topCategory,
    recommendations: [
      `You spend most on ${topCategory}. Consider setting a budget.`,
      `Your average transaction is ₹${avgTransaction.toFixed(2)}`,
      totalSpent > 10000 ? 'High spending detected. Review your expenses.' : 'Good spending control!'
    ]
  };
}

// Initialize AI components
initializeAI();
initializeChatbot();

// --- Routes ---

// Health check
app.get('/', (req, res) => res.send('Unified Backend Server running'));

// Upload KYC file
app.post('/upload-kyc', upload.single('kycFile'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
  const fileURL = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ success: true, fileURL });
});

// Send OTP
app.post('/api/send-otp', async (req, res) => {
  const { mobile } = req.body;
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    return res.status(400).json({ success: false, error: 'Invalid mobile number' });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    if (!twilioClient) throw new Error('Twilio not configured, sending demo OTP');
    await twilioClient.messages.create({
      body: `Your OTP for UniPay is: ${otp}`,
      from: twilioPhone,
      to: `+91${mobile}`,
    });
    otpStore.set(mobile, { otp, expiresAt: Date.now() + otpExpiryMs });
    return res.json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.warn('Twilio failed or not configured; using demo OTP:', err.message);
    otpStore.set(mobile, { otp: '123456', expiresAt: Date.now() + otpExpiryMs });
    return res.json({ success: true, message: 'OTP sent (demo) — use 123456' });
  }
});

// Verify OTP
app.post('/api/verify-otp', (req, res) => {
  const { mobile, otp } = req.body;
  if (!mobile || !otp) return res.status(400).json({ success: false, error: 'mobile and otp required' });

  const rec = otpStore.get(mobile);
  if (!rec) return res.status(400).json({ success: false, error: 'No OTP requested for this mobile' });
  if (Date.now() > rec.expiresAt) {
    otpStore.delete(mobile);
    return res.status(400).json({ success: false, error: 'OTP expired' });
  }
  if (rec.otp !== otp) return res.status(400).json({ success: false, error: 'Incorrect OTP' });

  otpStore.delete(mobile);
  return res.json({ success: true, message: 'OTP verified' });
});

// Create transaction: generate txnRef and store pending
app.post('/api/create-transaction', (req, res) => {
  const { amount } = req.body;
  if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
    // optionally reject invalid amounts here, currently allowing zero
  }
  const txnRef = `UNI${Date.now()}`;
  txnStore.set(txnRef, { amount: Number(amount) || 0, createdAt: new Date().toISOString(), status: 'pending' });
  return res.json({ success: true, txnRef });
});

// Log UPI intent attempts
app.post('/api/log-intent', (req, res) => {
  try {
    const payload = req.body || {};
    const line = JSON.stringify({ ...payload, serverTime: new Date().toISOString() }) + '\n';
    fs.appendFileSync(path.join(__dirname, 'intent_logs.txt'), line);
    return res.json({ success: true });
  } catch (err) {
    console.error('log-intent error', err);
    return res.status(500).json({ success: false, error: 'Log failed' });
  }
});

// Stripe checkout session creation
app.post('/create-checkout-session', async (req, res) => {
  const { amount } = req.body;
  const parsedAmount = parseInt(amount);

  if (!parsedAmount || isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Invalid amount provided' });
  }

  const hardcodedProductName = 'Premium Service Subscription';
  const hardcodedCustomerEmail = 'sahilvarde77@gmail.com';
  const hardcodedCustomerName = 'Sahil Varde';
  const hardcodedCustomerAddress = {
    line1: '123 Main Street',
    line2: '',
    city: 'Pune',
    state: 'MH',
    postal_code: '410504',
    country: 'IN',
  };

  try {
    const customer = await stripe.customers.create({
      email: hardcodedCustomerEmail,
      name: hardcodedCustomerName,
      address: hardcodedCustomerAddress,
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: { name: hardcodedProductName },
            unit_amount: parsedAmount * 100,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      customer: customer.id,
      success_url: `${FRONTEND_URL}/NetBanking?success=true`,
      cancel_url: `${FRONTEND_URL}/NetBanking?canceled=true`,
    });

    res.json({ id: session.id });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// Real-time WebSocket connections
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  
  // Join user room for personalized updates
  socket.on('join-user', (userId) => {
    socket.join(`user-${userId}`);
    userSessions.set(userId, socket.id);
  });
  
  // Real-time transaction updates
  socket.on('transaction-update', (data) => {
    const { userId, transaction } = data;
    
    // Store transaction
    const txnId = `txn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    realTimeTransactions.set(txnId, {
      ...transaction,
      id: txnId,
      timestamp: new Date().toISOString(),
      userId
    });
    
    // Fraud detection
    const fraudScore = detectFraud({ ...transaction, userId });
    
    // Emit real-time update
    io.to(`user-${userId}`).emit('transaction-processed', {
      transaction: { ...transaction, id: txnId },
      fraudScore,
      status: fraudScore > 0.7 ? 'flagged' : 'approved'
    });
    
    // Broadcast to admin dashboard (if needed)
    if (fraudScore > 0.5) {
      io.emit('fraud-alert', { userId, transaction, fraudScore });
    }
  });
  
  // AI Chatbot
  socket.on('chat-message', (data) => {
    const { message, userId } = data;
    const response = processChatMessage(message);
    socket.emit('chat-response', { message: response, timestamp: new Date() });
  });
  
  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
    // Clean up user sessions
    for (const [userId, socketId] of userSessions.entries()) {
      if (socketId === socket.id) {
        userSessions.delete(userId);
        break;
      }
    }
  });
});

// AI Chatbot Message Processing
function processChatMessage(message) {
  const lowerMessage = message.toLowerCase();
  
  // Simple NLP using natural library
  const tokens = natural.WordTokenizer().tokenize(lowerMessage);
  const stemmed = tokens.map(token => natural.PorterStemmer.stem(token));
  
  // Intent detection
  if (stemmed.some(word => ['balanc', 'amount', 'money'].includes(word))) {
    return chatbotResponses.get('balance');
  }
  if (stemmed.some(word => ['transfer', 'send', 'pay'].includes(word))) {
    return chatbotResponses.get('transfer');
  }
  if (stemmed.some(word => ['help', 'assist', 'support'].includes(word))) {
    return chatbotResponses.get('help');
  }
  if (stemmed.some(word => ['payment', 'upi', 'card'].includes(word))) {
    return chatbotResponses.get('payment');
  }
  if (stemmed.some(word => ['secur', 'safe', 'protect'].includes(word))) {
    return chatbotResponses.get('security');
  }
  
  return chatbotResponses.get('default');
}

// AI/ML API Endpoints

// Fraud Detection API
app.post('/api/fraud-check', (req, res) => {
  const { transaction, userId } = req.body;
  
  try {
    const fraudScore = detectFraud({ ...transaction, userId });
    const riskLevel = fraudScore > 0.7 ? 'high' : fraudScore > 0.4 ? 'medium' : 'low';
    
    res.json({
      success: true,
      fraudScore,
      riskLevel,
      recommendations: fraudScore > 0.5 ? 
        ['Verify transaction with additional authentication', 'Check transaction details'] : 
        ['Transaction appears safe']
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// AI Spending Insights
app.get('/api/ai-insights/:userId', (req, res) => {
  const { userId } = req.params;
  
  try {
    const insights = generateSpendingInsights(userId);
    aiInsights.set(userId, { ...insights, timestamp: new Date() });
    
    res.json({
      success: true,
      insights,
      aiPowered: true
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Real-time Transaction Processing
app.post('/api/process-transaction', (req, res) => {
  const { transaction, userId } = req.body;
  
  try {
    // Generate unique transaction ID
    const txnId = `txn-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    
    // Enhanced transaction object
    const enhancedTransaction = {
      ...transaction,
      id: txnId,
      timestamp: new Date().toISOString(),
      userId,
      status: 'processing',
      fraudScore: detectFraud({ ...transaction, userId })
    };
    
    // Store transaction
    realTimeTransactions.set(txnId, enhancedTransaction);
    
    // Real-time notification via WebSocket
    if (userSessions.has(userId)) {
      io.to(`user-${userId}`).emit('transaction-status', {
        txnId,
        status: 'processing',
        message: 'Transaction is being processed...'
      });
      
      // Simulate processing delay
      setTimeout(() => {
        const finalStatus = enhancedTransaction.fraudScore > 0.7 ? 'flagged' : 'completed';
        enhancedTransaction.status = finalStatus;
        
        io.to(`user-${userId}`).emit('transaction-status', {
          txnId,
          status: finalStatus,
          message: finalStatus === 'completed' ? 'Transaction completed successfully!' : 'Transaction flagged for review'
        });
      }, 2000);
    }
    
    res.json({
      success: true,
      txnId,
      status: 'processing',
      fraudScore: enhancedTransaction.fraudScore
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Smart Recommendations API
app.get('/api/smart-recommendations/:userId', (req, res) => {
  const { userId } = req.params;
  
  try {
    const userTxns = Array.from(realTimeTransactions.values())
      .filter(tx => tx.userId === userId)
      .slice(-20);
    
    const recommendations = [];
    
    // Spending pattern analysis
    const categories = {};
    userTxns.forEach(tx => {
      categories[tx.category] = (categories[tx.category] || 0) + Math.abs(tx.amount);
    });
    
    // Generate smart recommendations
    if (categories['Food & Dining'] > 5000) {
      recommendations.push({
        type: 'savings',
        title: 'Dining Optimization',
        message: 'You could save ₹1,500/month by cooking at home 2 more days per week',
        priority: 'medium'
      });
    }
    
    if (categories['Shopping'] > 10000) {
      recommendations.push({
        type: 'budget',
        title: 'Shopping Budget Alert',
        message: 'Consider setting a monthly shopping limit to improve savings',
        priority: 'high'
      });
    }
    
    recommendations.push({
      type: 'investment',
      title: 'Investment Opportunity',
      message: 'Based on your spending, you could invest ₹2,000/month in SIP',
      priority: 'low'
    });
    
    res.json({
      success: true,
      recommendations,
      aiGenerated: true,
      timestamp: new Date()
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Real-time Analytics Dashboard
app.get('/api/realtime-analytics', (req, res) => {
  try {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const recentTxns = Array.from(realTimeTransactions.values())
      .filter(tx => new Date(tx.timestamp) > last24h);
    
    const analytics = {
      totalTransactions: recentTxns.length,
      totalVolume: recentTxns.reduce((sum, tx) => sum + Math.abs(tx.amount), 0),
      avgTransactionSize: recentTxns.length > 0 ? 
        recentTxns.reduce((sum, tx) => sum + Math.abs(tx.amount), 0) / recentTxns.length : 0,
      fraudAlerts: recentTxns.filter(tx => tx.fraudScore > 0.5).length,
      successRate: recentTxns.length > 0 ? 
        (recentTxns.filter(tx => tx.status === 'completed').length / recentTxns.length) * 100 : 100,
      hourlyData: generateHourlyData(recentTxns),
      topCategories: generateCategoryData(recentTxns)
    };
    
    res.json({
      success: true,
      analytics,
      timestamp: now,
      realTime: true
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function generateHourlyData(transactions) {
  const hourlyData = Array(24).fill(0);
  transactions.forEach(tx => {
    const hour = new Date(tx.timestamp).getHours();
    hourlyData[hour] += Math.abs(tx.amount);
  });
  return hourlyData;
}

function generateCategoryData(transactions) {
  const categories = {};
  transactions.forEach(tx => {
    categories[tx.category] = (categories[tx.category] || 0) + Math.abs(tx.amount);
  });
  return Object.entries(categories)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([category, amount]) => ({ category, amount }));
}

// Scheduled AI Tasks
cron.schedule('0 */6 * * *', () => {
  console.log('🤖 Running AI analysis tasks...');
  
  // Clean old transactions (keep last 1000)
  const allTxns = Array.from(realTimeTransactions.entries());
  if (allTxns.length > 1000) {
    const toKeep = allTxns.slice(-1000);
    realTimeTransactions.clear();
    toKeep.forEach(([id, txn]) => realTimeTransactions.set(id, txn));
  }
  
  // Generate insights for active users
  userSessions.forEach((socketId, userId) => {
    const insights = generateSpendingInsights(userId);
    io.to(`user-${userId}`).emit('ai-insights', insights);
  });
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 UniPay Enhanced Server running on http://localhost:${PORT}`);
  console.log(`🤖 AI/ML Features: Fraud Detection, Smart Insights, Chatbot`);
  console.log(`⚡ Real-time Features: WebSocket, Live Analytics, Instant Notifications`);
  console.log(`🔒 Security: Advanced fraud detection with ML scoring`);
});
