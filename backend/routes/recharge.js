const express = require('express');
const router = express.Router();

// Mobile recharge
router.post('/mobile', async (req, res) => {
  try {
    const { mobile, amount, operator } = req.body;
    res.json({
      success: true,
      message: 'Mobile recharged successfully',
      transactionId: `recharge_${Date.now()}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;