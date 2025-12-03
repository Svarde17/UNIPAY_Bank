const Razorpay = require('razorpay');

let razorpayClient;

const initializeRazorpay = () => {
  try {
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      razorpayClient = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });
      console.log('💳 Razorpay initialized successfully');
    } else {
      console.warn('⚠️ Razorpay not configured - missing credentials');
    }
  } catch (error) {
    console.error('❌ Razorpay initialization failed:', error.message);
  }
};

const getRazorpay = () => {
  if (!razorpayClient) {
    throw new Error('Razorpay not initialized');
  }
  return razorpayClient;
};

module.exports = {
  initializeRazorpay,
  getRazorpay
};