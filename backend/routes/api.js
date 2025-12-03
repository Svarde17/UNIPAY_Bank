const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth');
const userRoutes = require('./user');
const paymentRoutes = require('./payments');
const transactionRoutes = require('./transactions');
const upiRoutes = require('./upi');
const analyticsRoutes = require('./analytics');
const kycRoutes = require('./kyc');
const beneficiariesRoutes = require('./beneficiaries');
const cardsRoutes = require('./cards');
const notificationsRoutes = require('./notifications');
const webhooksRoutes = require('./webhooks');
const walletRoutes = require('./wallet');
const loansRoutes = require('./loans');
const adminRoutes = require('./admin');
const fraudRoutes = require('./fraud');
const billsRoutes = require('./bills');
const rechargeRoutes = require('./recharge');
const scheduleRoutes = require('./schedule');

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/payments', paymentRoutes);
router.use('/transactions', transactionRoutes);
router.use('/upi', upiRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/kyc', kycRoutes);
router.use('/beneficiaries', beneficiariesRoutes);
router.use('/cards', cardsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/webhooks', webhooksRoutes);
router.use('/wallet', walletRoutes);
router.use('/loans', loansRoutes);
router.use('/admin', adminRoutes);
router.use('/fraud', fraudRoutes);
router.use('/bills', billsRoutes);
router.use('/recharge', rechargeRoutes);
router.use('/schedule', scheduleRoutes);
router.use('/merchants', require('./merchants'));
router.use('/dashboard', require('./dashboard'));
router.use('/test', require('./test'));
router.use('/banking', require('./banking'));
router.use('/mpin', require('./mpin'));
router.use('/quick-pay', require('./quickpay'));
router.use('/analytics', require('./analytics'));

// Legacy routes for backward compatibility
router.use('/send-otp', require('./auth'));
router.use('/verify-otp', require('./auth'));

// Health check
router.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'UniPay API'
  });
});

module.exports = router;