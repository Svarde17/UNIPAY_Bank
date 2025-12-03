const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { getDB } = require('../config/firebase');
const { getRazorpay } = require('../config/razorpay');
const { getStripe } = require('../config/stripe');
const { getEmailTransporter } = require('../config/email');
const { detectHighRiskTransaction } = require('../middleware/highRiskDetection');

// Create Razorpay Order
router.post('/create-order', detectHighRiskTransaction, async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, notes, userId, merchantInfo } = req.body;
    const razorpay = getRazorpay();
    const db = getDB();

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid amount'
      });
    }

    const options = {
      amount: amount * 100, // Convert to paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      notes: {
        ...notes,
        userId: userId,
        merchantInfo: JSON.stringify(merchantInfo || {})
      }
    };

    const order = await razorpay.orders.create(options);
    
    // Store order in Firebase
    await db.collection('orders').doc(order.id).set({
      ...order,
      created_at: new Date(),
      status: 'created',
      userId: userId,
      merchantInfo: merchantInfo
    });

    console.log('✅ Order created:', order.id);

    res.json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt
      }
    });

  } catch (error) {
    console.error('❌ Order creation failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Verify Razorpay Payment
router.post('/verify-payment', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      user_details
    } = req.body;
    const db = getDB();

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (isAuthentic) {
      // Get order details from Firebase
      const orderDoc = await db.collection('orders').doc(razorpay_order_id).get();
      const order = orderDoc.exists ? orderDoc.data() : null;
      
      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Order not found'
        });
      }

      // Create transaction record
      const transaction = {
        transactionId: `txn_${Date.now()}`,
        id: `txn_${Date.now()}`,
        order_id: razorpay_order_id,
        payment_id: razorpay_payment_id,
        amount: order.amount / 100, // Convert back to rupees
        currency: order.currency,
        status: 'completed',
        type: 'debit',
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        user_details: user_details || {},
        receipt: order.receipt,
        userId: order.userId,
        merchantInfo: order.merchantInfo,
        category: order.merchantInfo?.category || 'Payment',
        paymentMethod: 'Razorpay',
        description: `Payment to ${order.merchantInfo?.name || 'Merchant'}`
      };
      
      // Update user profile in Firebase
      if (order.userId) {
        const userRef = db.collection('users').doc(order.userId);
        const userDoc = await userRef.get();
        
        if (userDoc.exists) {
          const userData = userDoc.data();
          const newBalance = (userData.balance || 0) - transaction.amount;
          const newTotalSpent = (userData.totalSpent || 0) + transaction.amount;
          
          await userRef.update({
            balance: newBalance,
            totalSpent: newTotalSpent,
            lastTransactionAt: new Date().toISOString()
          });
          
          console.log(`✅ User ${order.userId} balance updated: ${newBalance}`);

          // Send email notification
          try {
            const emailTransporter = getEmailTransporter();
            if (userData.email) {
              await emailTransporter.sendMail({
                from: process.env.EMAIL_USER,
                to: userData.email,
                subject: 'UniPay - Payment Successful!',
                html: `
                  <h2>Payment Successful!</h2>
                  <p>₹${transaction.amount} payment completed</p>
                  <p><strong>Transaction ID:</strong> ${transaction.id}</p>
                  <p><strong>Merchant:</strong> ${transaction.merchantInfo?.name || 'Unknown'}</p>
                  <p><strong>New Balance:</strong> ₹${userData.balance - transaction.amount}</p>
                `
              });
            }
          } catch (emailError) {
            console.log('Email notification failed');
          }
        }
      }

      await db.collection('transactions').doc(transaction.transactionId).set(transaction);
      console.log(`✅ Transaction ${transaction.transactionId} recorded`);
      
      // Update order status
      await db.collection('orders').doc(razorpay_order_id).update({
        status: 'paid',
        payment_id: razorpay_payment_id,
        paid_at: new Date()
      });

      console.log('✅ Payment verified:', razorpay_payment_id);

      // Emit real-time update
      req.io.emit('payment_success', {
        transaction_id: transaction.id,
        payment_id: razorpay_payment_id,
        amount: transaction.amount
      });

      res.json({
        success: true,
        transaction,
        message: 'Payment verified successfully'
      });

    } else {
      console.log('❌ Payment verification failed');
      res.status(400).json({
        success: false,
        error: 'Payment verification failed'
      });
    }

  } catch (error) {
    console.error('❌ Payment verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Create Stripe Payment Intent
router.post('/create-payment-intent', detectHighRiskTransaction, async (req, res) => {
  try {
    const { amount, currency = 'inr', userId } = req.body;
    const stripeClient = getStripe();

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount: amount * 100, // Convert to paise
      currency,
      metadata: { userId }
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stripe webhook handler
router.post('/webhook', async (req, res) => {
  try {
    const { type, data } = req.body;
    const db = getDB();
    
    if (type === 'payment_intent.succeeded') {
      const paymentIntent = data.object;
      const userId = paymentIntent.metadata.userId;
      
      // Create transaction record
      const transaction = {
        transactionId: `stripe_${paymentIntent.id}`,
        userId,
        amount: paymentIntent.amount / 100,
        type: 'debit',
        description: 'Stripe payment',
        status: 'completed',
        paymentMethod: 'stripe',
        createdAt: new Date().toISOString(),
        category: 'Payment'
      };
      
      await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    }
    
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create Stripe Checkout Session (Legacy route)
router.post('/create-checkout-session', async (req, res) => {
  try {
    const { amount, userId } = req.body;
    const stripeClient = getStripe();

    const session = await stripeClient.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'inr',
          product_data: {
            name: 'UniPay Payment',
          },
          unit_amount: amount * 100,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/dashboard?payment=success`,
      cancel_url: `${process.env.FRONTEND_URL}/dashboard?payment=cancelled`,
      metadata: { userId }
    });

    res.json({
      success: true,
      sessionId: session.id,
      url: session.url
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Test Razorpay connection
router.get('/test-razorpay', async (req, res) => {
  try {
    const razorpay = getRazorpay();
    
    // Create a test order
    const order = await razorpay.orders.create({
      amount: 100, // ₹1 in paise
      currency: 'INR',
      receipt: `test_${Date.now()}`
    });
    
    res.json({
      success: true,
      message: 'Razorpay is working!',
      testOrder: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Razorpay connection failed'
    });
  }
});

module.exports = router;