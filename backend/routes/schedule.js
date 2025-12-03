const express = require('express');
const router = express.Router();

// Schedule payment
router.post('/payment', async (req, res) => {
  try {
    const { amount, date, recipient } = req.body;
    res.json({
      success: true,
      message: 'Payment scheduled successfully',
      scheduleId: `schedule_${Date.now()}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;