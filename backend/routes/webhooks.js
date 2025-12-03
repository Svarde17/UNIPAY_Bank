const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { getDB } = require('../config/firebase');

// Razorpay webhook
router.post('/razorpay', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);
    
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(body)
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const { event, payload } = req.body;
    const db = getDB();

    switch (event) {
      case 'payment.captured':
        await db.collection('webhook_events').add({
          type: 'payment_captured',
          paymentId: payload.payment.entity.id,
          orderId: payload.payment.entity.order_id,
          amount: payload.payment.entity.amount,
          timestamp: new Date().toISOString()
        });
        break;

      case 'payment.failed':
        await db.collection('webhook_events').add({
          type: 'payment_failed',
          paymentId: payload.payment.entity.id,
          orderId: payload.payment.entity.order_id,
          timestamp: new Date().toISOString()
        });
        break;
    }

    res.json({ status: 'ok' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stripe webhook
router.post('/stripe', async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const { getStripe } = require('../config/stripe');
    const stripe = getStripe();
    
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    const db = getDB();

    switch (event.type) {
      case 'payment_intent.succeeded':
        await db.collection('webhook_events').add({
          type: 'stripe_payment_succeeded',
          paymentIntentId: event.data.object.id,
          amount: event.data.object.amount,
          timestamp: new Date().toISOString()
        });
        break;

      case 'payment_intent.payment_failed':
        await db.collection('webhook_events').add({
          type: 'stripe_payment_failed',
          paymentIntentId: event.data.object.id,
          timestamp: new Date().toISOString()
        });
        break;
    }

    res.json({ received: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;