const { getDB } = require('../config/firebase');
const { getEmailTransporter } = require('../config/email');
const { getTwilio } = require('../config/twilio');

const HIGH_RISK_THRESHOLD = 50000; // ₹50,000

const detectHighRiskTransaction = async (req, res, next) => {
  try {
    const { amount, userId } = req.body;
    
    if (amount >= HIGH_RISK_THRESHOLD) {
      const db = getDB();
      
      // Get user details
      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }
      
      const userData = userDoc.data();
      
      // Check if account is frozen
      if (userData.accountStatus === 'frozen') {
        return res.status(403).json({ 
          success: false, 
          error: 'Account is frozen. Please contact bank to unfreeze.',
          code: 'ACCOUNT_FROZEN'
        });
      }
      
      // Create high-risk transaction record
      const highRiskTransaction = {
        id: `hr_${Date.now()}`,
        userId,
        amount,
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
        userDetails: {
          name: userData.name,
          email: userData.email,
          mobile: userData.mobile
        },
        verificationAttempts: 0,
        maxAttempts: 3,
        verificationDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
        originalRequest: req.body
      };
      
      await db.collection('high_risk_transactions').doc(highRiskTransaction.id).set(highRiskTransaction);
      
      // Trigger verification process
      await initiateVerificationProcess(highRiskTransaction);
      
      // Block the transaction temporarily
      return res.status(202).json({
        success: false,
        message: 'High-risk transaction detected. Verification required.',
        code: 'HIGH_RISK_VERIFICATION_REQUIRED',
        verificationId: highRiskTransaction.id,
        estimatedTime: '24 hours'
      });
    }
    
    next();
  } catch (error) {
    console.error('High-risk detection error:', error);
    next();
  }
};

const initiateVerificationProcess = async (transaction) => {
  try {
    const db = getDB();
    
    // Send email notification
    await sendEmailVerification(transaction);
    
    // Send SMS notification
    await sendSMSVerification(transaction);
    
    // Create admin notification
    await createAdminNotification(transaction);
    
    console.log(`🚨 High-risk verification initiated for transaction ${transaction.id}`);
  } catch (error) {
    console.error('Verification process error:', error);
  }
};

const sendEmailVerification = async (transaction) => {
  try {
    const emailTransporter = getEmailTransporter();
    
    await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: transaction.userDetails.email,
      subject: '🚨 UniPay - High-Risk Transaction Verification Required',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">🚨 High-Risk Transaction Alert</h2>
          <p>Dear ${transaction.userDetails.name},</p>
          <p>We detected a high-value transaction of <strong>₹${transaction.amount.toLocaleString()}</strong> from your account.</p>
          
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #dc2626; margin: 0 0 10px 0;">Verification Required</h3>
            <p style="margin: 0;">Our security team will contact you within 24 hours to verify this transaction.</p>
          </div>
          
          <p><strong>Transaction Details:</strong></p>
          <ul>
            <li>Amount: ₹${transaction.amount.toLocaleString()}</li>
            <li>Time: ${new Date(transaction.createdAt).toLocaleString()}</li>
            <li>Verification ID: ${transaction.id}</li>
          </ul>
          
          <p><strong>What happens next?</strong></p>
          <ol>
            <li>Our team will call you on ${transaction.userDetails.mobile}</li>
            <li>You'll need to verify your identity and transaction details</li>
            <li>If verified, the transaction will be processed</li>
            <li>If not verified after 3 attempts, your account will be temporarily frozen</li>
          </ol>
          
          <p style="color: #dc2626;"><strong>Important:</strong> If you did not initiate this transaction, please contact us immediately.</p>
          
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>UniPay Security Team</strong><br>
            Email: security@unipay.com<br>
            Phone: 1800-123-4567</p>
          </div>
        </div>
      `
    });
  } catch (error) {
    console.error('Email verification error:', error);
  }
};

const sendSMSVerification = async (transaction) => {
  try {
    const twilio = getTwilio();
    
    await twilio.messages.create({
      body: `🚨 UniPay Alert: High-risk transaction of ₹${transaction.amount.toLocaleString()} detected. Our team will call you for verification within 24hrs. Verification ID: ${transaction.id}. If not initiated by you, call 1800-123-4567 immediately.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${transaction.userDetails.mobile}`
    });
  } catch (error) {
    console.error('SMS verification error:', error);
  }
};

const createAdminNotification = async (transaction) => {
  try {
    const db = getDB();
    
    const adminNotification = {
      id: `admin_notif_${Date.now()}`,
      type: 'high_risk_transaction',
      priority: 'high',
      transactionId: transaction.id,
      userId: transaction.userId,
      amount: transaction.amount,
      userDetails: transaction.userDetails,
      status: 'pending',
      createdAt: new Date().toISOString(),
      assignedTo: null,
      verificationDeadline: transaction.verificationDeadline
    };
    
    await db.collection('admin_notifications').doc(adminNotification.id).set(adminNotification);
  } catch (error) {
    console.error('Admin notification error:', error);
  }
};

module.exports = {
  detectHighRiskTransaction,
  initiateVerificationProcess,
  HIGH_RISK_THRESHOLD
};