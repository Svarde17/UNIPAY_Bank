const express = require('express');
const router = express.Router();
const { getTwilio } = require('../config/twilio');

// Add CORS headers for OTP routes
router.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// In-memory OTP storage (use Redis in production)
const otpStore = new Map();

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP
router.post('/send', async (req, res) => {
  try {
    console.log('📱 OTP Send Request:', req.body);
    const { mobile } = req.body;
    
    if (!mobile) {
      return res.status(400).json({ success: false, error: 'Mobile number is required' });
    }

    // Format mobile number for Indian numbers
    let formattedMobile = mobile.toString().trim();
    if (!formattedMobile.startsWith('+')) {
      formattedMobile = formattedMobile.startsWith('91') ? `+${formattedMobile}` : `+91${formattedMobile}`;
    }

    console.log(`📱 Formatted mobile: ${formattedMobile}`);

    const otp = generateOTP();
    const expiryTime = Date.now() + 5 * 60 * 1000; // 5 minutes

    // Store OTP
    otpStore.set(formattedMobile, {
      otp,
      expiryTime,
      attempts: 0
    });

    console.log(`📱 Generated OTP: ${otp}`);

    // Mock SMS for testing (since US Twilio number can't send to Indian numbers)
    if (process.env.NODE_ENV === 'development') {
      console.log(`🧪 MOCK SMS - OTP for ${formattedMobile}: ${otp}`);
      console.log(`📱 In production, this would be sent via SMS`);
    } else {
      // Real SMS sending (only works if you have proper Twilio setup)
      try {
        const twilioClient = getTwilio();
        const message = await twilioClient.messages.create({
          body: `Your UniPay OTP is: ${otp}. Valid for 5 minutes. Do not share with anyone.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: formattedMobile
        });
        console.log(`📱 SMS sent successfully. SID: ${message.sid}`);
      } catch (twilioError) {
        console.error('📱 Twilio error:', twilioError);
        throw new Error(`SMS sending failed: ${twilioError.message}`);
      }
    }

    console.log(`📱 OTP sent to ${formattedMobile}: ${otp}`);

    res.json({
      success: true,
      message: 'OTP sent successfully',
      mobile: formattedMobile
    });

  } catch (error) {
    console.error('❌ OTP send error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send OTP. Please try again.'
    });
  }
});

// Verify OTP
router.post('/verify', async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ success: false, error: 'Mobile number and OTP are required' });
    }

    // Format mobile number
    let formattedMobile = mobile.toString().trim();
    if (!formattedMobile.startsWith('+')) {
      formattedMobile = formattedMobile.startsWith('91') ? `+${formattedMobile}` : `+91${formattedMobile}`;
    }

    const storedData = otpStore.get(formattedMobile);

    if (!storedData) {
      return res.status(400).json({ success: false, error: 'OTP not found. Please request a new OTP.' });
    }

    // Check expiry
    if (Date.now() > storedData.expiryTime) {
      otpStore.delete(formattedMobile);
      return res.status(400).json({ success: false, error: 'OTP has expired. Please request a new OTP.' });
    }

    // Check attempts
    if (storedData.attempts >= 3) {
      otpStore.delete(formattedMobile);
      return res.status(400).json({ success: false, error: 'Too many failed attempts. Please request a new OTP.' });
    }

    // Verify OTP
    if (storedData.otp !== otp.toString()) {
      storedData.attempts++;
      return res.status(400).json({ 
        success: false, 
        error: `Invalid OTP. ${3 - storedData.attempts} attempts remaining.` 
      });
    }

    // OTP verified successfully
    otpStore.delete(formattedMobile);
    
    console.log(`✅ OTP verified for ${formattedMobile}`);

    res.json({
      success: true,
      message: 'OTP verified successfully',
      mobile: formattedMobile
    });

  } catch (error) {
    console.error('OTP verify error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify OTP. Please try again.'
    });
  }
});

// Test endpoint
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'OTP routes are working',
    twilio: !!process.env.TWILIO_ACCOUNT_SID,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;