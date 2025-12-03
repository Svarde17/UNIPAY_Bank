const express = require('express');
require('dotenv').config();

const { initializeTwilio } = require('./config/twilio');
const otpRoutes = require('./routes/otp');

const app = express();
app.use(express.json());

// Initialize Twilio
initializeTwilio();

// Add OTP routes
app.use('/api/otp', otpRoutes);

// Test endpoint
app.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'OTP Test Server Running',
    twilio: !!process.env.TWILIO_ACCOUNT_SID
  });
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log(`🧪 OTP Test Server running on http://localhost:${PORT}`);
  console.log(`📱 Twilio configured: ${!!process.env.TWILIO_ACCOUNT_SID}`);
  console.log('\n📋 Test endpoints:');
  console.log(`   GET  http://localhost:${PORT}/test`);
  console.log(`   POST http://localhost:${PORT}/api/otp/send`);
  console.log(`   POST http://localhost:${PORT}/api/otp/verify`);
});

module.exports = app;