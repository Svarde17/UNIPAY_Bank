const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const axios = require('axios');
const cron = require('node-cron');
const { Server } = require('socket.io');
const http = require('http');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:8080",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 5000;

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/unipay', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Razorpay Instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:8080",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database Schemas
const UserSchema = new mongoose.Schema({
  userId: { type: String, unique: true, required: true },
  name: String,
  email: String,
  mobile: String,
  upiId: String,
  balance: { type: Number, default: 50000 },
  walletBalance: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  kycStatus: { type: String, default: 'pending' },
  creditScore: { type: Number, default: 750 },
  createdAt: { type: Date, default: Date.now },
  lastLogin: Date,
  isActive: { type: Boolean, default: true }
});

const TransactionSchema = new mongoose.Schema({
  transactionId: { type: String, unique: true, required: true },
  userId: { type: String, required: true },
  type: { type: String, enum: ['debit', 'credit'], required: true },
  amount: { type: Number, required: true },
  description: String,
  category: String,
  subcategory: String,
  recipientUpiId: String,
  recipientName: String,
  recipientMobile: String,
  paymentMethod: String,
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  merchantInfo: {
    name: String,
    category: String,
    icon: String
  },
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  metadata: mongoose.Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now },
  completedAt: Date
});

const WalletSchema = new mongoose.Schema({
  upiId: { type: String, unique: true, required: true },
  userId: String,
  accountHolder: String,
  bankName: String,
  accountNumber: String,
  balance: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const LoanSchema = new mongoose.Schema({
  loanId: { type: String, unique: true, required: true },
  userId: { type: String, required: true },
  type: { type: String, enum: ['personal', 'home', 'car', 'education', 'business'] },
  amount: Number,
  interestRate: Number,
  tenure: Number,
  monthlyEmi: Number,
  status: { type: String, enum: ['applied', 'approved', 'rejected', 'active', 'closed'] },
  appliedAt: { type: Date, default: Date.now },
  approvedAt: Date,
  documents: [String]
});

const InvestmentSchema = new mongoose.Schema({
  investmentId: { type: String, unique: true, required: true },
  userId: { type: String, required: true },
  type: { type: String, enum: ['mutual_fund', 'fixed_deposit', 'stocks', 'gold', 'crypto'] },
  name: String,
  amount: Number,
  currentValue: Number,
  returns: Number,
  returnsPercentage: Number,
  purchaseDate: { type: Date, default: Date.now },
  maturityDate: Date,
  status: { type: String, enum: ['active', 'matured', 'sold'] }
});

const InsuranceSchema = new mongoose.Schema({
  policyId: { type: String, unique: true, required: true },
  userId: { type: String, required: true },
  type: { type: String, enum: ['life', 'health', 'vehicle', 'travel', 'home'] },
  provider: String,
  policyName: String,
  premium: Number,
  coverageAmount: Number,
  startDate: Date,
  endDate: Date,
  status: { type: String, enum: ['active', 'expired', 'claimed'] }
});

const BillPaymentSchema = new mongoose.Schema({
  billId: { type: String, unique: true, required: true },
  userId: { type: String, required: true },
  type: { type: String, enum: ['electricity', 'gas', 'water', 'mobile', 'broadband', 'dth', 'insurance'] },
  provider: String,
  accountNumber: String,
  amount: Number,
  dueDate: Date,
  paidDate: Date,
  status: { type: String, enum: ['pending', 'paid', 'overdue'] },
  isRecurring: { type: Boolean, default: false },
  recurringFrequency: String
});

// Models
const User = mongoose.model('User', UserSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);
const Wallet = mongoose.model('Wallet', WalletSchema);
const Loan = mongoose.model('Loan', LoanSchema);
const Investment = mongoose.model('Investment', InvestmentSchema);
const Insurance = mongoose.model('Insurance', InsuranceSchema);
const BillPayment = mongoose.model('BillPayment', BillPaymentSchema);

// Initialize default wallet
const initializeDefaultWallet = async () => {
  try {
    const existingWallet = await Wallet.findOne({ upiId: 'sahilvarde17-1@oksbi' });
    if (!existingWallet) {
      await new Wallet({
        upiId: 'sahilvarde17-1@oksbi',
        userId: 'default_user',
        accountHolder: 'Sahil Varde',
        bankName: 'State Bank of India',
        accountNumber: '****1234',
        balance: 100000
      }).save();
      console.log('✅ Default wallet initialized');
    }
  } catch (error) {
    console.error('❌ Error initializing default wallet:', error);
  }
};

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'unipay_secret', (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// ==================== USER MANAGEMENT ====================

// Register User
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, mobile, upiId } = req.body;
    const userId = `user_${Date.now()}`;

    const user = new User({
      userId,
      name,
      email,
      mobile,
      upiId: upiId || `${mobile}@upi`
    });

    await user.save();

    const token = jwt.sign({ userId }, process.env.JWT_SECRET || 'unipay_secret');

    res.json({
      success: true,
      user: { userId, name, email, mobile, upiId: user.upiId },
      token
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Login User
app.post('/api/auth/login', async (req, res) => {
  try {
    const { mobile } = req.body;
    let user = await User.findOne({ mobile });

    if (!user) {
      const userId = `user_${Date.now()}`;
      user = new User({
        userId,
        mobile,
        name: `User ${mobile.slice(-4)}`,
        upiId: `${mobile}@upi`
      });
      await user.save();
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign({ userId: user.userId }, process.env.JWT_SECRET || 'unipay_secret');

    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
        mobile: user.mobile,
        upiId: user.upiId,
        balance: user.balance,
        walletBalance: user.walletBalance
      },
      token
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get User Profile
app.get('/api/user/:userId', async (req, res) => {
  try {
    const user = await User.findOne({ userId: req.params.userId });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== UPI TRANSFERS ====================

// Send Money via UPI
app.post('/api/upi/transfer', async (req, res) => {
  try {
    const { fromUserId, toUpiId, amount, description, pin } = req.body;

    // Validate sender
    const sender = await User.findOne({ userId: fromUserId });
    if (!sender || sender.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }

    // Find or create recipient wallet
    let recipientWallet = await Wallet.findOne({ upiId: toUpiId });
    if (!recipientWallet) {
      recipientWallet = new Wallet({
        upiId: toUpiId,
        accountHolder: `User ${toUpiId.split('@')[0]}`,
        bankName: 'Unknown Bank',
        balance: 0
      });
      await recipientWallet.save();
    }

    const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create debit transaction for sender
    const debitTransaction = new Transaction({
      transactionId: `${transactionId}_debit`,
      userId: fromUserId,
      type: 'debit',
      amount: amount,
      description: description || `Sent to ${toUpiId}`,
      category: 'Transfer',
      recipientUpiId: toUpiId,
      paymentMethod: 'UPI',
      status: 'completed',
      completedAt: new Date()
    });

    // Create credit transaction for recipient
    const creditTransaction = new Transaction({
      transactionId: `${transactionId}_credit`,
      userId: recipientWallet.userId || 'unknown',
      type: 'credit',
      amount: amount,
      description: description || `Received from ${sender.upiId}`,
      category: 'Transfer',
      recipientUpiId: sender.upiId,
      paymentMethod: 'UPI',
      status: 'completed',
      completedAt: new Date()
    });

    // Update balances
    sender.balance -= amount;
    sender.totalSpent += amount;
    await sender.save();

    recipientWallet.balance += amount;
    await recipientWallet.save();

    // Save transactions
    await debitTransaction.save();
    await creditTransaction.save();

    // Real-time updates
    io.emit(`user_${fromUserId}`, {
      type: 'transaction',
      transaction: debitTransaction
    });

    res.json({
      success: true,
      transaction: debitTransaction,
      newBalance: sender.balance,
      message: `₹${amount} sent successfully to ${toUpiId}`
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add Money to Wallet
app.post('/api/wallet/add-money', async (req, res) => {
  try {
    const { userId, amount, paymentMethod } = req.body;
    const targetUpiId = 'sahilvarde17-1@oksbi';

    // Find user and target wallet
    const user = await User.findOne({ userId });
    const targetWallet = await Wallet.findOne({ upiId: targetUpiId });

    if (!user || !targetWallet) {
      return res.status(404).json({ success: false, error: 'User or wallet not found' });
    }

    const transactionId = `add_money_${Date.now()}`;

    // Create transaction
    const transaction = new Transaction({
      transactionId,
      userId,
      type: 'credit',
      amount,
      description: `Added money to wallet via ${paymentMethod}`,
      category: 'Wallet',
      paymentMethod,
      status: 'completed',
      completedAt: new Date()
    });

    // Update balances
    user.walletBalance += amount;
    user.totalEarned += amount;
    targetWallet.balance += amount;

    await user.save();
    await targetWallet.save();
    await transaction.save();

    res.json({
      success: true,
      transaction,
      newWalletBalance: user.walletBalance,
      message: `₹${amount} added successfully to wallet`
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== TRANSACTIONS ====================

// Get User Transactions
app.get('/api/transactions/user/:userId', async (req, res) => {
  try {
    const { page = 1, limit = 20, category, status, type } = req.query;
    const query = { userId: req.params.userId };

    if (category) query.category = category;
    if (status) query.status = status;
    if (type) query.type = type;

    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    res.json({
      success: true,
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Transaction Details
app.get('/api/transactions/:transactionId', async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ transactionId: req.params.transactionId });
    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    res.json({ success: true, transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== ANALYTICS ====================

// Get User Analytics
app.get('/api/analytics/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const { period = '30d' } = req.query;

    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = { createdAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } };
        break;
      case '30d':
        dateFilter = { createdAt: { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } };
        break;
      case '90d':
        dateFilter = { createdAt: { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) } };
        break;
    }

    const transactions = await Transaction.find({ userId, ...dateFilter });
    
    const analytics = {
      totalSpent: transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0),
      totalEarned: transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0),
      transactionCount: transactions.length,
      categorySpending: {},
      monthlySpending: {},
      topMerchants: {},
      spendingTrends: []
    };

    // Category analysis
    transactions.forEach(tx => {
      if (tx.type === 'debit') {
        const category = tx.category || 'Others';
        analytics.categorySpending[category] = (analytics.categorySpending[category] || 0) + tx.amount;
      }
    });

    // Monthly spending
    transactions.forEach(tx => {
      if (tx.type === 'debit') {
        const month = tx.createdAt.toISOString().slice(0, 7);
        analytics.monthlySpending[month] = (analytics.monthlySpending[month] || 0) + tx.amount;
      }
    });

    res.json({ success: true, analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== LOANS ====================

// Apply for Loan
app.post('/api/loans/apply', async (req, res) => {
  try {
    const { userId, type, amount, tenure, purpose } = req.body;
    
    const user = await User.findOne({ userId });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const interestRates = {
      personal: 12.5,
      home: 8.5,
      car: 9.5,
      education: 10.5,
      business: 14.0
    };

    const interestRate = interestRates[type] || 12.0;
    const monthlyEmi = calculateEMI(amount, interestRate, tenure);

    const loan = new Loan({
      loanId: `loan_${Date.now()}`,
      userId,
      type,
      amount,
      interestRate,
      tenure,
      monthlyEmi,
      status: user.creditScore >= 700 ? 'approved' : 'applied'
    });

    await loan.save();

    res.json({
      success: true,
      loan,
      message: loan.status === 'approved' ? 'Loan approved!' : 'Loan application submitted'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get User Loans
app.get('/api/loans/user/:userId', async (req, res) => {
  try {
    const loans = await Loan.find({ userId: req.params.userId }).sort({ appliedAt: -1 });
    res.json({ success: true, loans });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== INVESTMENTS ====================

// Create Investment
app.post('/api/investments/create', async (req, res) => {
  try {
    const { userId, type, name, amount } = req.body;

    const user = await User.findOne({ userId });
    if (!user || user.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }

    const investment = new Investment({
      investmentId: `inv_${Date.now()}`,
      userId,
      type,
      name,
      amount,
      currentValue: amount,
      returns: 0,
      returnsPercentage: 0,
      status: 'active'
    });

    // Deduct amount from user balance
    user.balance -= amount;
    await user.save();
    await investment.save();

    // Create transaction
    const transaction = new Transaction({
      transactionId: `inv_txn_${Date.now()}`,
      userId,
      type: 'debit',
      amount,
      description: `Investment in ${name}`,
      category: 'Investment',
      status: 'completed',
      completedAt: new Date()
    });
    await transaction.save();

    res.json({ success: true, investment });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get User Investments
app.get('/api/investments/user/:userId', async (req, res) => {
  try {
    const investments = await Investment.find({ userId: req.params.userId }).sort({ purchaseDate: -1 });
    res.json({ success: true, investments });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== BILL PAYMENTS ====================

// Pay Bill
app.post('/api/bills/pay', async (req, res) => {
  try {
    const { userId, type, provider, accountNumber, amount } = req.body;

    const user = await User.findOne({ userId });
    if (!user || user.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }

    const bill = new BillPayment({
      billId: `bill_${Date.now()}`,
      userId,
      type,
      provider,
      accountNumber,
      amount,
      paidDate: new Date(),
      status: 'paid'
    });

    // Deduct amount
    user.balance -= amount;
    user.totalSpent += amount;
    await user.save();
    await bill.save();

    // Create transaction
    const transaction = new Transaction({
      transactionId: `bill_${Date.now()}`,
      userId,
      type: 'debit',
      amount,
      description: `${type} bill payment - ${provider}`,
      category: 'Bills',
      status: 'completed',
      completedAt: new Date()
    });
    await transaction.save();

    res.json({ success: true, bill, transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get User Bills
app.get('/api/bills/user/:userId', async (req, res) => {
  try {
    const bills = await BillPayment.find({ userId: req.params.userId }).sort({ paidDate: -1 });
    res.json({ success: true, bills });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== RECHARGES ====================

// Mobile Recharge
app.post('/api/recharge/mobile', async (req, res) => {
  try {
    const { userId, mobile, operator, amount, plan } = req.body;

    const user = await User.findOne({ userId });
    if (!user || user.balance < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }

    // Simulate recharge API call
    const rechargeResult = await simulateRecharge(mobile, operator, amount);

    if (rechargeResult.success) {
      user.balance -= amount;
      user.totalSpent += amount;
      await user.save();

      const transaction = new Transaction({
        transactionId: `recharge_${Date.now()}`,
        userId,
        type: 'debit',
        amount,
        description: `Mobile recharge - ${mobile}`,
        category: 'Recharge',
        status: 'completed',
        completedAt: new Date(),
        metadata: { mobile, operator, plan }
      });
      await transaction.save();

      res.json({
        success: true,
        transaction,
        message: `Recharge successful for ${mobile}`
      });
    } else {
      res.status(400).json({ success: false, error: 'Recharge failed' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== UTILITY FUNCTIONS ====================

function calculateEMI(principal, rate, tenure) {
  const monthlyRate = rate / (12 * 100);
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / 
              (Math.pow(1 + monthlyRate, tenure) - 1);
  return Math.round(emi);
}

async function simulateRecharge(mobile, operator, amount) {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  return { success: true, transactionId: `rech_${Date.now()}` };
}

// ==================== REAL-TIME FEATURES ====================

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

// ==================== CRON JOBS ====================

// Update investment returns daily
cron.schedule('0 0 * * *', async () => {
  try {
    const investments = await Investment.find({ status: 'active' });
    
    for (const investment of investments) {
      const randomReturn = (Math.random() - 0.5) * 0.02; // -1% to +1% daily
      investment.currentValue *= (1 + randomReturn);
      investment.returns = investment.currentValue - investment.amount;
      investment.returnsPercentage = (investment.returns / investment.amount) * 100;
      await investment.save();
    }
    
    console.log('✅ Investment returns updated');
  } catch (error) {
    console.error('❌ Error updating investments:', error);
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'UniPay Enhanced Backend is running',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Initialize and start server
const startServer = async () => {
  try {
    await mongoose.connection.once('open', () => {
      console.log('✅ MongoDB connected');
    });
    
    await initializeDefaultWallet();
    
    server.listen(PORT, () => {
      console.log(`🚀 UniPay Enhanced Backend running on http://localhost:${PORT}`);
      console.log(`💳 Razorpay Integration: ${process.env.RAZORPAY_KEY_ID ? 'Configured' : 'Not Configured'}`);
      console.log(`🗄️ Database: MongoDB Connected`);
      console.log(`📡 WebSocket: Enabled for real-time updates`);
    });
  } catch (error) {
    console.error('❌ Server startup error:', error);
  }
};

startServer();

module.exports = app;