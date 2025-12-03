const express = require('express');
const router = express.Router();
const {
  getPendingTransactions,
  getAdminNotifications,
  assignTransaction,
  recordVerificationAttempt,
  manuallyApproveTransaction,
  rejectTransaction
} = require('../controllers/highRiskController');

// Get all pending high-risk transactions
router.get('/pending', getPendingTransactions);

// Get admin notifications
router.get('/notifications', getAdminNotifications);

// Assign transaction to admin
router.post('/:transactionId/assign', assignTransaction);

// Record verification attempt
router.post('/:transactionId/verify', recordVerificationAttempt);

// Manually approve transaction
router.post('/:transactionId/approve', manuallyApproveTransaction);

// Reject transaction
router.post('/:transactionId/reject', rejectTransaction);

module.exports = router;