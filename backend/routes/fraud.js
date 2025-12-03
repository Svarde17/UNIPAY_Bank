const express = require('express');
const router = express.Router();

// Report fraud
router.post('/report', async (req, res) => {
  try {
    const { transactionId, reason, userId } = req.body;
    const { getDB } = require('../config/firebase');
    const { getEmailTransporter } = require('../config/email');
    const db = getDB();
    
    const reportId = `fraud_${Date.now()}`;
    
    // Save fraud report
    await db.collection('fraud_reports').doc(reportId).set({
      reportId,
      transactionId,
      userId,
      reason,
      status: 'pending',
      reportedAt: new Date().toISOString()
    });
    
    // Send email to admin
    try {
      const emailTransporter = getEmailTransporter();
      await emailTransporter.sendMail({
        from: process.env.EMAIL_USER,
        to: 'sahilvarde77@gmail.com',
        subject: 'UniPay - Fraud Alert!',
        html: `
          <h2>Fraud Report Received</h2>
          <p><strong>Report ID:</strong> ${reportId}</p>
          <p><strong>Transaction ID:</strong> ${transactionId}</p>
          <p><strong>User ID:</strong> ${userId}</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p><a href="http://localhost:5000/api/admin/approve-fraud/${reportId}">Approve</a> | 
             <a href="http://localhost:5000/api/admin/reject-fraud/${reportId}">Reject</a></p>
        `
      });
    } catch (emailError) {
      console.log('Email notification failed');
    }
    
    res.json({
      success: true,
      message: 'Fraud reported successfully',
      reportId
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;