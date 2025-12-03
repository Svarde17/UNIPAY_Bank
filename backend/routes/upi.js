const express = require('express');
const router = express.Router();

// UPI Transfer with High-Risk Detection
router.post('/transfer', async (req, res) => {
  try {
    const { fromUserId, toUpiId, amount, description, pin } = req.body;

    // Validate input
    if (!fromUserId || !toUpiId || !amount || !pin) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Check for high-risk transaction (>50,000)
    if (amount > 50000) {
      console.log(`🚨 HIGH-RISK TRANSACTION DETECTED: ₹${amount}`);
      
      // Log high-risk transaction
      const highRiskData = {
        userId: fromUserId,
        amount: amount,
        type: 'UPI_TRANSFER',
        recipient: toUpiId,
        timestamp: new Date().toISOString(),
        riskLevel: amount > 100000 ? 'CRITICAL' : 'HIGH'
      };

      // Return high-risk response
      return res.status(403).json({
        success: false,
        isHighRisk: true,
        error: 'High-value transaction detected. Additional verification required.',
        message: `Transaction of ₹${amount.toLocaleString()} requires manual verification for security.`,
        riskScore: Math.min(90, 50 + (amount / 1000)),
        verificationRequired: true,
        securityCode: 'HIGH_RISK_001',
        recommendedAction: amount > 100000 ? 'Contact customer support' : 'Verify via OTP',
        supportContact: '1800-123-UNIPAY'
      });
    }

    // Process normal transaction
    const { getDB } = require('../config/firebase');
    const db = getDB();

    // Get sender details
    const senderDoc = await db.collection('users').doc(fromUserId).get();
    if (!senderDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Sender not found'
      });
    }

    const senderData = senderDoc.data();
    
    // Check balance
    if ((senderData.balance || 0) < amount) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient balance'
      });
    }

    // Create transaction
    const transactionId = `UPI${Date.now()}`;
    const transaction = {
      transactionId,
      fromUserId,
      toUpiId,
      amount,
      description: description || `UPI transfer to ${toUpiId}`,
      type: 'debit',
      category: 'UPI Transfer',
      status: 'completed',
      paymentMethod: 'UPI',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };

    // Update sender balance
    const newBalance = senderData.balance - amount;
    await db.collection('users').doc(fromUserId).update({
      balance: newBalance,
      totalSpent: (senderData.totalSpent || 0) + amount,
      lastTransactionAt: new Date().toISOString()
    });

    // Save transaction
    await db.collection('transactions').doc(transactionId).set(transaction);

    console.log(`✅ UPI Transfer completed: ₹${amount} from ${fromUserId} to ${toUpiId}`);

    res.json({
      success: true,
      message: `₹${amount.toLocaleString()} sent successfully to ${toUpiId}`,
      transaction,
      newBalance
    });

  } catch (error) {
    console.error('UPI Transfer Error:', error);
    res.status(500).json({
      success: false,
      error: 'Transfer failed. Please try again.'
    });
  }
});

// UPI Payment Status Check
router.get('/status/:transactionId', async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { getDB } = require('../config/firebase');
    const db = getDB();

    const transactionDoc = await db.collection('transactions').doc(transactionId).get();
    
    if (!transactionDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      transaction: transactionDoc.data()
    });

  } catch (error) {
    console.error('UPI Status Check Error:', error);
    res.status(500).json({
      success: false,
      error: 'Unable to check transaction status'
    });
  }
});

module.exports = router;