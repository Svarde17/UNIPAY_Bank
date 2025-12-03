require('dotenv').config();
const { initializeTwilio, getTwilio } = require('./config/twilio');

async function testOTP() {
  try {
    console.log('🧪 Testing OTP functionality...');
    
    // Initialize Twilio
    initializeTwilio();
    const twilioClient = getTwilio();
    
    // Test mobile number (replace with your number)
    const testMobile = '+919876543210'; // Replace with your mobile
    const testOTP = '123456';
    
    console.log(`📱 Sending test SMS to: ${testMobile}`);
    
    const message = await twilioClient.messages.create({
      body: `Your UniPay test OTP is: ${testOTP}. This is a test message.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: testMobile
    });
    
    console.log('✅ SMS sent successfully!');
    console.log(`📧 Message SID: ${message.sid}`);
    console.log(`📱 Status: ${message.status}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
  }
}

testOTP();