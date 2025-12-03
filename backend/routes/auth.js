const express = require('express');
const router = express.Router();
const { sendOTP, verifyOTP, register } = require('../controllers/authController');

// Send OTP
router.post('/send-otp', sendOTP);
router.post('/', sendOTP); // Legacy route

// Verify OTP
router.post('/verify-otp', verifyOTP);

// Register user
router.post('/register', register);

module.exports = router;