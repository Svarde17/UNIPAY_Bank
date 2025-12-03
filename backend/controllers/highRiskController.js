const { getDB } = require('../config/firebase');
const { getEmailTransporter } = require('../config/email');
const { getTwilio } = require('../config/twilio');

// Get all pending high-risk transactions for admin
const getPendingTransactions = async (req, res) => {
  try {
    const db = getDB();
    
    const snapshot = await db.collection('high_risk_transactions')
      .where('status', '==', 'pending_verification')
      .get();
    
    const transactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Sort by creation time (newest first)
    transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json({
      success: true,
      transactions,
      count: transactions.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get admin notifications
const getAdminNotifications = async (req, res) => {
  try {
    const db = getDB();
    
    const snapshot = await db.collection('admin_notifications')
      .where('status', '==', 'pending')
      .get();
    
    const notifications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json({
      success: true,
      notifications,
      count: notifications.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Assign transaction to admin for verification
const assignTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { adminId, adminName } = req.body;
    const db = getDB();
    
    await db.collection('high_risk_transactions').doc(transactionId).update({
      assignedTo: adminId,
      assignedAdminName: adminName,
      assignedAt: new Date().toISOString(),
      status: 'under_verification'
    });
    
    // Update admin notification
    const notifSnapshot = await db.collection('admin_notifications')
      .where('transactionId', '==', transactionId)
      .get();
    
    if (!notifSnapshot.empty) {
      const notifDoc = notifSnapshot.docs[0];
      await notifDoc.ref.update({
        assignedTo: adminId,
        assignedAdminName: adminName,
        status: 'assigned'
      });
    }
    
    res.json({
      success: true,
      message: 'Transaction assigned successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Record verification attempt
const recordVerificationAttempt = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { method, result, notes, adminId } = req.body; // method: 'call' | 'email', result: 'success' | 'no_response' | 'failed'
    const db = getDB();
    
    const transactionRef = db.collection('high_risk_transactions').doc(transactionId);
    const transactionDoc = await transactionRef.get();
    
    if (!transactionDoc.exists) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }
    
    const transactionData = transactionDoc.data();
    const newAttempts = transactionData.verificationAttempts + 1;
    
    // Create verification log
    const verificationLog = {
      id: `verify_${Date.now()}`,
      transactionId,
      adminId,
      method,
      result,
      notes,
      attemptNumber: newAttempts,
      timestamp: new Date().toISOString()
    };
    
    await db.collection('verification_logs').doc(verificationLog.id).set(verificationLog);
    
    // Update transaction
    const updateData = {
      verificationAttempts: newAttempts,
      lastVerificationAttempt: new Date().toISOString(),
      lastVerificationResult: result
    };
    
    if (result === 'success') {
      updateData.status = 'verified';
      updateData.verifiedAt = new Date().toISOString();
      updateData.verifiedBy = adminId;
      
      // Process the original transaction
      await processVerifiedTransaction(transactionData);
      
    } else if (newAttempts >= transactionData.maxAttempts) {
      updateData.status = 'verification_failed';
      updateData.failedAt = new Date().toISOString();
      
      // Freeze user account
      await freezeUserAccount(transactionData.userId, transactionId);
    }
    
    await transactionRef.update(updateData);
    
    res.json({
      success: true,
      message: 'Verification attempt recorded',
      attemptsRemaining: Math.max(0, transactionData.maxAttempts - newAttempts),
      status: updateData.status || transactionData.status
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Process verified transaction
const processVerifiedTransaction = async (transactionData) => {
  try {
    const db = getDB();
    
    // Create the actual transaction
    const transaction = {
      transactionId: `txn_verified_${Date.now()}`,
      ...transactionData.originalRequest,
      status: 'completed',
      type: 'debit',
      timestamp: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      verificationId: transactionData.id,
      isHighRiskVerified: true
    };
    
    await db.collection('transactions').doc(transaction.transactionId).set(transaction);
    
    // Update user balance
    const userRef = db.collection('users').doc(transactionData.userId);
    const userDoc = await userRef.get();
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      const newBalance = (userData.balance || 0) - transaction.amount;
      
      await userRef.update({
        balance: newBalance,
        lastTransactionAt: new Date().toISOString()
      });
    }
    
    // Send success notification
    await sendVerificationSuccessNotification(transactionData);
    
    console.log(`✅ High-risk transaction ${transactionData.id} processed successfully`);
  } catch (error) {
    console.error('Process verified transaction error:', error);
  }
};

// Freeze user account
const freezeUserAccount = async (userId, transactionId) => {
  try {
    const db = getDB();
    
    await db.collection('users').doc(userId).update({
      accountStatus: 'frozen',
      frozenAt: new Date().toISOString(),
      frozenReason: `Failed verification for high-risk transaction ${transactionId}`,
      frozenBy: 'system'
    });
    
    // Send account frozen notification
    const userDoc = await db.collection('users').doc(userId).get();
    if (userDoc.exists) {
      await sendAccountFrozenNotification(userDoc.data());
    }
    
    console.log(`🔒 Account ${userId} frozen due to failed verification`);
  } catch (error) {
    console.error('Freeze account error:', error);
  }
};

// Send verification success notification
const sendVerificationSuccessNotification = async (transactionData) => {
  try {
    const emailTransporter = getEmailTransporter();
    
    await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: transactionData.userDetails.email,
      subject: '✅ UniPay - Transaction Verified and Processed',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #16a34a;">✅ Transaction Verified Successfully</h2>
          <p>Dear ${transactionData.userDetails.name},</p>
          <p>Your high-value transaction has been successfully verified and processed.</p>
          
          <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #16a34a; margin: 0 0 10px 0;">Transaction Completed</h3>
            <p style="margin: 0;">Amount: ₹${transactionData.amount.toLocaleString()}</p>
            <p style="margin: 0;">Verification ID: ${transactionData.id}</p>
            <p style="margin: 0;">Processed At: ${new Date().toLocaleString()}</p>
          </div>
          
          <p>Thank you for your cooperation with our security verification process.</p>
          
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>UniPay Team</strong></p>
          </div>
        </div>
      `
    });
  } catch (error) {
    console.error('Success notification error:', error);
  }
};

// Send account frozen notification
const sendAccountFrozenNotification = async (userData) => {
  try {
    const emailTransporter = getEmailTransporter();
    const twilio = getTwilio();
    
    // Email notification
    await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userData.email,
      subject: '🔒 UniPay - Account Temporarily Frozen',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">🔒 Account Temporarily Frozen</h2>
          <p>Dear ${userData.name},</p>
          <p>Your UniPay account has been temporarily frozen due to failed verification of a high-risk transaction.</p>
          
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #dc2626; margin: 0 0 10px 0;">What happened?</h3>
            <p style="margin: 0;">We attempted to verify a high-value transaction but were unable to reach you after multiple attempts.</p>
          </div>
          
          <div style="background: #fffbeb; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #d97706; margin: 0 0 10px 0;">To Unfreeze Your Account</h3>
            <ol style="margin: 10px 0;">
              <li>Visit your nearest UniPay branch with valid ID</li>
              <li>Call our customer service: 1800-123-4567</li>
              <li>Complete identity verification process</li>
            </ol>
          </div>
          
          <p><strong>Required Documents:</strong></p>
          <ul>
            <li>Government-issued Photo ID</li>
            <li>Account details</li>
            <li>Recent transaction history</li>
          </ul>
          
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>UniPay Customer Service</strong><br>
            Phone: 1800-123-4567<br>
            Email: support@unipay.com<br>
            Available: 24/7</p>
          </div>
        </div>
      `
    });
    
    // SMS notification
    await twilio.messages.create({
      body: `🔒 UniPay: Your account is temporarily frozen due to failed transaction verification. Please call 1800-123-4567 or visit nearest branch with ID to unfreeze. Available 24/7.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${userData.mobile}`
    });
  } catch (error) {
    console.error('Frozen notification error:', error);
  }
};

// Manually approve transaction (admin override)
const manuallyApproveTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { adminId, reason } = req.body;
    const db = getDB();
    
    const transactionRef = db.collection('high_risk_transactions').doc(transactionId);
    const transactionDoc = await transactionRef.get();
    
    if (!transactionDoc.exists) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }
    
    const transactionData = transactionDoc.data();
    
    await transactionRef.update({
      status: 'manually_approved',
      manuallyApprovedBy: adminId,
      manuallyApprovedAt: new Date().toISOString(),
      approvalReason: reason
    });
    
    // Process the transaction
    await processVerifiedTransaction(transactionData);
    
    res.json({
      success: true,
      message: 'Transaction manually approved and processed'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Reject transaction
const rejectTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { adminId, reason } = req.body;
    const db = getDB();
    
    await db.collection('high_risk_transactions').doc(transactionId).update({
      status: 'rejected',
      rejectedBy: adminId,
      rejectedAt: new Date().toISOString(),
      rejectionReason: reason
    });
    
    res.json({
      success: true,
      message: 'Transaction rejected successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getPendingTransactions,
  getAdminNotifications,
  assignTransaction,
  recordVerificationAttempt,
  manuallyApproveTransaction,
  rejectTransaction
};