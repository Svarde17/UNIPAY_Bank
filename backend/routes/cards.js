const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');
const { getStripe } = require('../config/stripe');

// Add card
router.post('/add', async (req, res) => {
  try {
    const { userId, cardNumber, expiryMonth, expiryYear, cvv, holderName } = req.body;
    const db = getDB();
    const stripe = getStripe();

    // Create payment method in Stripe
    const paymentMethod = await stripe.paymentMethods.create({
      type: 'card',
      card: {
        number: cardNumber,
        exp_month: expiryMonth,
        exp_year: expiryYear,
        cvc: cvv,
      },
      billing_details: {
        name: holderName,
      },
    });

    const card = {
      id: `card_${Date.now()}`,
      userId,
      stripePaymentMethodId: paymentMethod.id,
      last4: cardNumber.slice(-4),
      brand: paymentMethod.card.brand,
      expiryMonth,
      expiryYear,
      holderName,
      addedAt: new Date().toISOString(),
      isActive: true
    };

    await db.collection('cards').doc(card.id).set(card);

    res.json({
      success: true,
      card: {
        id: card.id,
        last4: card.last4,
        brand: card.brand,
        holderName: card.holderName
      },
      message: 'Card added successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user cards
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const snapshot = await db.collection('cards')
      .where('userId', '==', userId)
      .where('isActive', '==', true)
      .get();

    const cards = snapshot.docs.map(doc => {
      const card = doc.data();
      return {
        id: card.id,
        last4: card.last4,
        brand: card.brand,
        holderName: card.holderName,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear
      };
    });

    res.json({
      success: true,
      cards
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Apply for debit card
router.post('/apply-debit/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const debitCard = {
      number: `4532${Math.random().toString().slice(2, 14)}`,
      expiryDate: `${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(new Date().getFullYear() + 5).slice(-2)}`,
      cvv: Math.floor(Math.random() * 900 + 100).toString(),
      status: 'active'
    };

    await db.collection('users').doc(userId).update({
      hasDebitCard: true,
      debitCard,
      updatedAt: new Date().toISOString()
    });

    res.json({ success: true, message: 'Debit card applied successfully', debitCard });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Apply for credit card
router.post('/apply-credit/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const creditCard = {
      number: `5555${Math.random().toString().slice(2, 14)}`,
      expiryDate: `${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(new Date().getFullYear() + 5).slice(-2)}`,
      cvv: Math.floor(Math.random() * 900 + 100).toString(),
      limit: 50000,
      used: 0,
      status: 'active'
    };

    await db.collection('users').doc(userId).update({
      hasCreditCard: true,
      creditCard,
      updatedAt: new Date().toISOString()
    });

    res.json({ success: true, message: 'Credit card applied successfully', creditCard });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Remove card
router.delete('/:cardId', async (req, res) => {
  try {
    const { cardId } = req.params;
    const db = getDB();

    await db.collection('cards').doc(cardId).update({
      isActive: false,
      deletedAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Card removed successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;