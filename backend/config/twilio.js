const twilio = require('twilio');

let twilioClient;

const initializeTwilio = () => {
  try {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      console.log('📱 Twilio initialized successfully');
    } else {
      console.warn('⚠️ Twilio not configured - missing credentials');
    }
  } catch (error) {
    console.error('❌ Twilio initialization failed:', error.message);
  }
};

const getTwilio = () => {
  if (!twilioClient) {
    throw new Error('Twilio not initialized');
  }
  return twilioClient;
};

module.exports = {
  initializeTwilio,
  getTwilio
};