const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');
const bcrypt = require('bcrypt');

// Create MPIN
router.post('/create', async (req, res) => {
  try {
    const { userId, mpin, email, name, mobile } = req.body;
    const db = getDB();
    
    // Hash MPIN
    const hashedMpin = await bcrypt.hash(mpin, 10);
    
    // Create user with MPIN
    const userData = {
      userId,
      name,
      email,
      mobile,
      mpin: hashedMpin,
      balance: 0,
      totalSpent: 0,
      accountNumber: `UNIPAY${Date.now().toString().slice(-8)}`,
      upiId: `${name.toLowerCase().replace(' ', '')}@unipay`,
      createdAt: new Date().toISOString(),
      mpinCreated: true
    };
    
    await db.collection('users').doc(userId).set(userData);
    
    res.json({
      success: true,
      message: 'Account created successfully with MPIN',
      user: { ...userData, mpin: undefined }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify MPIN
router.post('/verify', async (req, res) => {
  try {
    const { userId, mpin } = req.body;
    const db = getDB();
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    const isValid = await bcrypt.compare(mpin, userData.mpin);
    
    res.json({
      success: true,
      valid: isValid,
      message: isValid ? 'MPIN verified' : 'Invalid MPIN'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add money with MPIN verification
router.post('/add-money', async (req, res) => {
  console.log('🔥 MPIN ROUTE CALLED - /api/mpin/add-money');
  console.log('Request body:', req.body);
  try {
    const { userId, amount, mpin, userEmail } = req.body;
    const db = getDB();
    
    console.log('Received userEmail from frontend:', userEmail);
    
    // Verify MPIN first
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const userData = userDoc.data();
    const isValidMpin = await bcrypt.compare(mpin, userData.mpin);
    
    if (!isValidMpin) {
      return res.status(400).json({ success: false, error: 'Invalid MPIN' });
    }
    
    // Add money
    const newBalance = (userData.balance || 0) + parseFloat(amount);
    await db.collection('users').doc(userId).update({
      balance: newBalance,
      lastTransactionAt: new Date().toISOString()
    });
    
    // Create transaction
    const transaction = {
      transactionId: `add_money_${Date.now()}`,
      userId,
      amount: parseFloat(amount),
      type: 'credit',
      description: 'Money added to account',
      status: 'completed',
      createdAt: new Date().toISOString(),
      category: 'Account Credit',
      paymentMethod: 'MPIN Verified'
    };
    
    await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    
    // Send email to the logged-in user
    try {
      const { getEmailTransporter } = require('../config/email');
      const emailTransporter = getEmailTransporter();
      
      // Use email from frontend (logged-in user) or fallback to database
      let emailToUse = userEmail || userData.email || userData.userEmail;
      console.log(`Email from frontend: ${userEmail}`);
      console.log(`Email from database: ${userData.email}`);
      console.log(`Final email to use: ${emailToUse}`);
      
      // Skip sending to hardcoded email
      if (emailToUse === 'sahilvarde77@gmail.com') {
        console.log('Detected hardcoded email, skipping email send');
        emailToUse = null;
      }
      
      // Update database with real email if we have it from frontend
      if (userEmail && userEmail !== userData.email) {
        await db.collection('users').doc(userId).update({ email: userEmail });
        console.log(`Updated database email to: ${userEmail}`);
      }
      
      // Send email if we have any email
      if (emailToUse && emailToUse.includes('@')) {
        console.log(`Sending MPIN email to: ${emailToUse}`);
        
        await emailTransporter.sendMail({
          from: process.env.EMAIL_USER,
          to: emailToUse,
          subject: 'UniPay - Money Added Successfully!',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Money Added Successfully!</h2>
              <p>Dear ${userData.name || 'Valued Customer'},</p>
              <p>₹${amount} has been successfully added to your UniPay account.</p>
              <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Transaction ID:</strong> ${transaction.transactionId}</p>
                <p><strong>Amount Added:</strong> ₹${amount}</p>
                <p><strong>New Balance:</strong> ₹${newBalance}</p>
                <p><strong>Date & Time:</strong> ${new Date().toLocaleString()}</p>
              </div>
              <p>Thank you for using UniPay!</p>
              <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply.</p>
            </div>
          `
        });
        console.log(`✅ MPIN Email sent successfully to: ${emailToUse}`);
      } else {
        console.log('⚠️ No valid email found for MPIN route, skipping email notification');
      }
    } catch (emailError) {
      console.log('❌ MPIN Email failed:', emailError.message);
    }
    
    res.json({
      success: true,
      newBalance,
      transaction,
      message: `₹${amount} added successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;