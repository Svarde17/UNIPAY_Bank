const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import the high-risk detection middleware
const { detectHighRiskTransaction } = require('./middleware/highRiskDetection');

const app = express();
app.use(cors());
app.use(express.json());

// Test endpoint to simulate high-risk transaction
app.post('/test-high-risk', detectHighRiskTransaction, (req, res) => {
  // If we reach here, the transaction is not high-risk
  res.json({
    success: true,
    message: 'Transaction processed normally',
    amount: req.body.amount
  });
});

// Test endpoint to create a sample user
app.post('/create-test-user', async (req, res) => {
  try {
    const { getDB } = require('./config/firebase');
    const db = getDB();
    
    const testUser = {
      name: 'Test User',
      email: 'test@example.com',
      mobile: '9876543210',
      balance: 100000,
      accountStatus: 'active',
      createdAt: new Date().toISOString()
    };
    
    await db.collection('users').doc('test_user_001').set(testUser);
    
    res.json({
      success: true,
      message: 'Test user created',
      userId: 'test_user_001'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log(`🧪 High-Risk Test Server running on http://localhost:${PORT}`);
  console.log('');
  console.log('Test Commands:');
  console.log('1. Create test user:');
  console.log('   POST http://localhost:5001/create-test-user');
  console.log('');
  console.log('2. Test normal transaction (₹1000):');
  console.log('   POST http://localhost:5001/test-high-risk');
  console.log('   Body: {"amount": 1000, "userId": "test_user_001"}');
  console.log('');
  console.log('3. Test high-risk transaction (₹75000):');
  console.log('   POST http://localhost:5001/test-high-risk');
  console.log('   Body: {"amount": 75000, "userId": "test_user_001"}');
});