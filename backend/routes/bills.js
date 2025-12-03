const express = require('express');
const router = express.Router();

// Pay bill
router.post('/pay', async (req, res) => {
  try {
    const { billType, amount, accountNumber } = req.body;
    res.json({
      success: true,
      message: `${billType} bill paid successfully`,
      transactionId: `bill_${Date.now()}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;