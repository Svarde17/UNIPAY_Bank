const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

// Import configurations
const { initializeFirebase, getDB } = require('./config/firebase');
const { initializeStripe } = require('./config/stripe');
const { initializeTwilio, getTwilio } = require('./config/twilio');
const { initializeEmail } = require('./config/email');
const { initializeRazorpay } = require('./config/razorpay');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:8080", "http://localhost:3000"],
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

// CORS and middleware
app.use(cors({
  origin: ["http://localhost:8080", "http://localhost:3000"],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`🔥 ${req.method} ${req.path}`);
  next();
});

// Make io available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ==================== TWILIO SMS ROUTES ====================

// Send OTP
app.post('/api/send-otp', async (req, res) => {
  try {
    const { mobile } = req.body;
    
    if (!mobile) {
      return res.status(400).json({ success: false, error: 'Mobile number required' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP in memory (in production, use Redis)
    global.otpStore = global.otpStore || {};
    global.otpStore[mobile] = {
      otp,
      expires: Date.now() + 5 * 60 * 1000 // 5 minutes
    };

    try {
      const twilioClient = getTwilio();
      await twilioClient.messages.create({
        body: `Your UniPay OTP is: ${otp}. Valid for 5 minutes. Do not share with anyone.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+91${mobile}`
      });

      res.json({
        success: true,
        message: 'OTP sent successfully'
      });
    } catch (twilioError) {
      console.log('Twilio error, using fallback:', twilioError.message);
      // Fallback for development
      res.json({
        success: true,
        message: 'OTP sent successfully',
        otp: process.env.NODE_ENV === 'development' ? otp : undefined
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify OTP
app.post('/api/verify-otp', async (req, res) => {
  try {
    const { mobile, otp } = req.body;
    
    if (!mobile || !otp) {
      return res.status(400).json({ success: false, error: 'Mobile and OTP required' });
    }

    const storedOTP = global.otpStore?.[mobile];
    
    if (!storedOTP) {
      return res.status(400).json({ success: false, error: 'OTP not found or expired' });
    }

    if (Date.now() > storedOTP.expires) {
      delete global.otpStore[mobile];
      return res.status(400).json({ success: false, error: 'OTP expired' });
    }

    if (storedOTP.otp !== otp) {
      return res.status(400).json({ success: false, error: 'Invalid OTP' });
    }

    // OTP verified, clean up
    delete global.otpStore[mobile];

    // Create/update user in Firebase
    const db = getDB();
    const userId = `user_${mobile}`;
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      await db.collection('users').doc(userId).set({
        userId,
        mobile,
        balance: 10000, // Welcome bonus
        totalSpent: 0,
        createdAt: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully',
      userId
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== LOAN MANAGEMENT ROUTES ====================

// Apply for loan
app.post('/api/loans/apply', async (req, res) => {
  try {
    const { userId, amount, purpose, tenure, type, income, employment } = req.body;
    
    if (!userId || !amount || !type || !tenure) {
      return res.status(400).json({
        success: false,
        error: 'Required fields: userId, amount, type, tenure'
      });
    }

    const db = getDB();
    const loanId = `LOAN${Date.now()}`;
    
    const loanData = {
      loanId,
      userId,
      type,
      amount: parseFloat(amount),
      purpose: purpose || type,
      tenure: parseInt(tenure),
      income: income ? parseFloat(income) : null,
      employment: employment || null,
      interestRate: 12.5,
      status: 'pending',
      appliedAt: new Date().toISOString(),
      monthlyEMI: Math.round((parseFloat(amount) * (1 + 0.125)) / parseInt(tenure))
    };

    await db.collection('loans').doc(loanId).set(loanData);
    
    // Send SMS notification
    try {
      const userDoc = await db.collection('users').doc(userId).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        console.log('📱 Sending SMS to:', userData.mobile);
        
        const twilioClient = getTwilio();
        const smsResult = await twilioClient.messages.create({
          body: `Your UniPay loan application ${loanId} for ₹${amount} has been submitted successfully. You will be notified once reviewed.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: `+91${userData.mobile}`
        });
        
        console.log('✅ SMS sent successfully:', smsResult.sid);
      } else {
        console.log('❌ User not found for SMS:', userId);
      }
    } catch (smsError) {
      console.log('❌ SMS notification failed:', smsError.message);
      console.log('📱 Twilio Error Details:', smsError);
    }
    
    res.json({
      success: true,
      message: 'Loan application submitted successfully',
      loanId,
      data: loanData
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user loans
app.get('/api/loans/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    const loansSnapshot = await db.collection('loans')
      .where('userId', '==', userId)
      .get();
    
    const loans = loansSnapshot.docs.map(doc => doc.data())
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    
    res.json({ success: true, loans });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin: Get all loans
app.get('/api/loans/admin/all', async (req, res) => {
  try {
    const db = getDB();
    const loansSnapshot = await db.collection('loans').get();
    const loans = loansSnapshot.docs.map(doc => doc.data())
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    
    res.json({ success: true, loans });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin: Approve/Reject loan with SMS notification
app.post('/api/loans/admin/approve', async (req, res) => {
  try {
    const { loanId, status, remarks } = req.body;
    
    if (!loanId || !status) {
      return res.status(400).json({
        success: false,
        error: 'Loan ID and status are required'
      });
    }

    const db = getDB();
    
    // Get loan details
    const loanDoc = await db.collection('loans').doc(loanId).get();
    if (!loanDoc.exists) {
      return res.status(404).json({ success: false, error: 'Loan not found' });
    }
    
    const loanData = loanDoc.data();
    const updateData = {
      status,
      updatedAt: new Date().toISOString(),
      remarks: remarks || null
    };
    
    let smsMessage = '';
    
    if (status === 'approved') {
      updateData.approvedAt = new Date().toISOString();
      
      // Credit loan amount to user's account
      const userDoc = await db.collection('users').doc(loanData.userId).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        const newBalance = (userData.balance || 0) + loanData.amount;
        
        await db.collection('users').doc(loanData.userId).update({
          balance: newBalance
        });
        
        // Create transaction record
        const transactionId = `TXN${Date.now()}`;
        await db.collection('transactions').doc(transactionId).set({
          transactionId,
          userId: loanData.userId,
          type: 'credit',
          amount: loanData.amount,
          description: `Loan disbursement - ${loanData.type} loan`,
          category: 'Loan',
          status: 'completed',
          paymentMethod: 'Loan Disbursement',
          createdAt: new Date().toISOString(),
          loanId: loanId
        });
        
        smsMessage = `Great news! Your UniPay loan ${loanId} for ₹${loanData.amount} has been APPROVED and credited to your account. EMI: ₹${loanData.monthlyEMI}/month`;
      }
    } else if (status === 'rejected') {
      updateData.rejectedAt = new Date().toISOString();
      smsMessage = `Your UniPay loan application ${loanId} has been rejected. ${remarks ? 'Reason: ' + remarks : 'Please contact support for details.'}`;
    }
    
    await db.collection('loans').doc(loanId).update(updateData);
    
    // Send SMS notification
    try {
      const userDoc = await db.collection('users').doc(loanData.userId).get();
      if (userDoc.exists && smsMessage) {
        const userData = userDoc.data();
        console.log('📱 Sending approval SMS to:', userData.mobile);
        
        const twilioClient = getTwilio();
        const smsResult = await twilioClient.messages.create({
          body: smsMessage,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: `+91${userData.mobile}`
        });
        
        console.log('✅ Approval SMS sent successfully:', smsResult.sid);
      } else {
        console.log('❌ User not found or no SMS message for:', loanData.userId);
      }
    } catch (smsError) {
      console.log('❌ Approval SMS failed:', smsError.message);
      console.log('📱 Twilio Error Details:', smsError);
    }
    
    res.json({
      success: true,
      message: `Loan ${status} successfully${status === 'approved' ? ' and amount credited' : ''}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PAYMENT ROUTES ====================

// Add money to wallet
app.post('/api/add-money', async (req, res) => {
  try {
    const { userId, amount } = req.body;
    
    if (!userId || !amount) {
      return res.status(400).json({ success: false, error: 'UserId and amount required' });
    }

    const db = getDB();
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const userData = userDoc.data();
    const newBalance = (userData.balance || 0) + parseFloat(amount);
    
    await db.collection('users').doc(userId).update({
      balance: newBalance
    });

    // Create transaction record
    const transactionId = `TXN${Date.now()}`;
    await db.collection('transactions').doc(transactionId).set({
      transactionId,
      userId,
      type: 'credit',
      amount: parseFloat(amount),
      description: 'Money added to wallet',
      category: 'Wallet',
      status: 'completed',
      paymentMethod: 'Bank Transfer',
      createdAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Money added successfully',
      newBalance
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user balance
app.get('/api/balance/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    console.log('📊 User data for balance check:', { userId, mobile: userData.mobile, balance: userData.balance });
    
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

// ==================== DASHBOARD ROUTES ====================

// Get dashboard stats
app.get('/api/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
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

// ==================== HEALTH CHECK ====================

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
    }
  });
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({ success: true, message: 'API is working' });
});

// Test Twilio SMS
app.post('/api/test-sms', async (req, res) => {
  try {
    const { mobile, message } = req.body;
    
    if (!mobile) {
      return res.status(400).json({ success: false, error: 'Mobile number required' });
    }

    const testMessage = message || 'Test SMS from UniPay! Your Twilio integration is working perfectly.';
    
    const twilioClient = getTwilio();
    const result = await twilioClient.messages.create({
      body: testMessage,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${mobile}`
    });

    res.json({
      success: true,
      message: 'SMS sent successfully',
      sid: result.sid,
      to: `+91${mobile}`
    });
  } catch (error) {
    console.error('Test SMS error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      details: error
    });
  }
});

// ==================== SOCKET.IO ====================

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

// ==================== ERROR HANDLER ====================

app.use((error, req, res, next) => {
  console.error('Global error:', error);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message
  });
});

// ==================== START SERVER ====================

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