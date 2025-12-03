const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { initializeTwilio } = require('./config/twilio');
const otpRoutes = require('./routes/otp');

const app = express();

// Initialize Twilio
initializeTwilio();

// Middleware
app.use(cors());
app.use(express.json());

// Add OTP routes
app.use('/api/otp', otpRoutes);

// Test endpoint
app.get('/test', (req, res) => {
  res.json({ success: true, message: 'Quick OTP test server running' });
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log(`🧪 Quick OTP Test Server running on http://localhost:${PORT}`);
  console.log(`📱 Test endpoints:`);
  console.log(`   GET  http://localhost:${PORT}/test`);
  console.log(`   GET  http://localhost:${PORT}/api/otp/test`);
  console.log(`   POST http://localhost:${PORT}/api/otp/send`);
});

// Handle errors
app.use((error, req, res, next) => {
  console.error('Error:', error);
  res.status(500).json({ success: false, error: error.message });
});