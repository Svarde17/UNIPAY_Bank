const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Add beneficiary
router.post('/', async (req, res) => {
  try {
    const { userId, name, upiId, accountNumber, ifsc, category } = req.body;
    const db = getDB();

    const beneficiary = {
      id: `ben_${Date.now()}`,
      userId,
      name,
      upiId,
      accountNumber,
      ifsc,
      category: category || 'Others',
      addedAt: new Date().toISOString(),
      isActive: true
    };

    await db.collection('beneficiaries').doc(beneficiary.id).set(beneficiary);

    res.json({
      success: true,
      beneficiary,
      message: 'Beneficiary added successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user beneficiaries
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const snapshot = await db.collection('beneficiaries')
      .where('userId', '==', userId)
      .where('isActive', '==', true)
      .get();

    const beneficiaries = snapshot.docs.map(doc => doc.data());

    res.json({
      success: true,
      beneficiaries
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete beneficiary
router.delete('/:beneficiaryId', async (req, res) => {
  try {
    const { beneficiaryId } = req.params;
    const db = getDB();

    await db.collection('beneficiaries').doc(beneficiaryId).update({
      isActive: false,
      deletedAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Beneficiary removed successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;