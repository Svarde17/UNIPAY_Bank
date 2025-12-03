const nodemailer = require('nodemailer');

let emailTransporter;

const initializeEmail = () => {
  try {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      emailTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });
      console.log('📧 Email service initialized successfully');
    } else {
      console.warn('⚠️ Email not configured - missing credentials');
    }
  } catch (error) {
    console.error('❌ Email initialization failed:', error.message);
  }
};

const getEmailTransporter = () => {
  if (!emailTransporter) {
    throw new Error('Email service not initialized');
  }
  return emailTransporter;
};

module.exports = {
  initializeEmail,
  getEmailTransporter
};