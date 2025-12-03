const { getDB } = require('../config/firebase');
const { getTwilio } = require('../config/twilio');
const { getEmailTransporter } = require('../config/email');

// In-memory OTP storage (use Redis in production)
const otpStore = new Map();

const sendOTP = async (req, res) => {
  try {
    const { mobile, purpose } = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP with expiry
    otpStore.set(mobile, {
      otp,
      purpose,
      expires: Date.now() + 5 * 60 * 1000 // 5 minutes
    });

    // Send OTP via Twilio (if configured)
    try {
      const twilioClient = getTwilio();
      await twilioClient.messages.create({
        body: `Your UniPay OTP is: ${otp}. Valid for 5 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+91${mobile}`
      });
    } catch (twilioError) {
      console.log('Twilio not configured, OTP logged:', otp);
    }

    console.log(`OTP for ${mobile}: ${otp}`);
    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const verifyOTP = (req, res) => {
  try {
    const { mobile, otp } = req.body;
    const storedOtp = otpStore.get(mobile);

    if (!storedOtp) {
      return res.status(400).json({ success: false, error: 'OTP not found or expired' });
    }

    if (Date.now() > storedOtp.expires) {
      otpStore.delete(mobile);
      return res.status(400).json({ success: false, error: 'OTP expired' });
    }

    if (storedOtp.otp !== otp) {
      return res.status(400).json({ success: false, error: 'Invalid OTP' });
    }

    otpStore.delete(mobile);
    res.json({ success: true, message: 'OTP verified successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

const register = async (req, res) => {
  try {
    const { name, email, mobile, upiId } = req.body;
    const userId = `user_${Date.now()}`;
    const db = getDB();

    const userData = {
      userId,
      name,
      email,
      mobile,
      upiId: upiId || `${mobile}@upi`,
      balance: 0,
      walletBalance: 0,
      totalSpent: 0,
      totalEarned: 0,
      createdAt: new Date().toISOString(),
      isActive: true
    };

    await db.collection('users').doc(userId).set(userData);

    // Send welcome email
    try {
      const emailTransporter = getEmailTransporter();
      await emailTransporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Welcome to UniPay - Account Created Successfully!',
        html: `
          <h2>Welcome to UniPay, ${name}!</h2>
          <p>Your account has been created successfully.</p>
          <p><strong>User ID:</strong> ${userId}</p>
          <p><strong>UPI ID:</strong> ${userData.upiId}</p>
          <p><strong>Initial Balance:</strong> ₹0</p>
          <p>Add money to start using UniPay!</p>
        `
      });
    } catch (emailError) {
      console.log('Email not configured, welcome email not sent');
    }

    res.json({ success: true, user: userData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  sendOTP,
  verifyOTP,
  register
};