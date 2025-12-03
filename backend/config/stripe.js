const stripe = require('stripe');

let stripeClient;

const initializeStripe = () => {
  try {
    if (process.env.STRIPE_SECRET_KEY) {
      stripeClient = stripe(process.env.STRIPE_SECRET_KEY);
      console.log('💰 Stripe initialized successfully');
    } else {
      console.warn('⚠️ Stripe not configured - missing STRIPE_SECRET_KEY');
    }
  } catch (error) {
    console.error('❌ Stripe initialization failed:', error.message);
  }
};

const getStripe = () => {
  if (!stripeClient) {
    throw new Error('Stripe not initialized');
  }
  return stripeClient;
};

module.exports = {
  initializeStripe,
  getStripe
};