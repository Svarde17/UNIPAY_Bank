const express = require('express');
const router = express.Router();

// Admin dashboard stats
router.get('/stats', async (req, res) => {
  try {
    res.json({
      success: true,
      stats: {
        totalUsers: 1000,
        totalTransactions: 5000,
        totalVolume: 1000000
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Approve fraud report
router.get('/approve-fraud/:reportId', async (req, res) => {
  try {
    const { reportId } = req.params;
    const { getDB } = require('../config/firebase');
    const { getEmailTransporter } = require('../config/email');
    const db = getDB();
    
    await db.collection('fraud_reports').doc(reportId).update({
      status: 'approved',
      approvedAt: new Date().toISOString()
    });
    
    // Send confirmation email
    try {
      const emailTransporter = getEmailTransporter();
      await emailTransporter.sendMail({
        from: process.env.EMAIL_USER,
        to: 'sahilvarde77@gmail.com',
        subject: 'UniPay - Fraud Report Approved',
        html: `<h2>Fraud Report ${reportId} has been approved</h2>`
      });
    } catch (emailError) {
      console.log('Email failed');
    }
    
    res.json({ success: true, message: 'Fraud report approved' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Reject fraud report
router.get('/reject-fraud/:reportId', async (req, res) => {
  try {
    const { reportId } = req.params;
    const { getDB } = require('../config/firebase');
    const db = getDB();
    
    await db.collection('fraud_reports').doc(reportId).update({
      status: 'rejected',
      rejectedAt: new Date().toISOString()
    });
    
    res.json({ success: true, message: 'Fraud report rejected' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;