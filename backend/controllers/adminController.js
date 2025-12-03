const { getDB } = require('../config/firebase');

// Approve transaction
const approveTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const db = getDB();
    
    await db.collection('transactions').doc(transactionId).update({
      status: 'approved',
      approvedAt: new Date().toISOString()
    });
    
    res.json({
      success: true,
      message: 'Transaction approved successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Reject transaction
const rejectTransaction = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const db = getDB();
    
    await db.collection('transactions').doc(transactionId).update({
      status: 'rejected',
      rejectedAt: new Date().toISOString()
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
  approveTransaction,
  rejectTransaction
};