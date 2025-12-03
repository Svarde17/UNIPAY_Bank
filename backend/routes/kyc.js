const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

let upload = null;
try {
  const multer = require('multer');
  const path = require('path');
  
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  });
  
  upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowedTypes = /jpeg|jpg|png|pdf/;
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);
      
      if (mimetype && extname) {
        return cb(null, true);
      } else {
        cb(new Error('Only images and PDF files are allowed'));
      }
    }
  });
} catch (error) {
  console.log('Multer not available, file upload disabled');
}

// Upload KYC documents
router.post('/upload', (req, res, next) => {
  if (!upload) {
    return res.status(500).json({ success: false, error: 'File upload not configured' });
  }
  upload.single('kycFile')(req, res, next);
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const { userId, documentType } = req.body;
    const db = getDB();

    const kycData = {
      userId,
      documentType,
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      uploadedAt: new Date().toISOString(),
      status: 'pending'
    };

    await db.collection('kyc_documents').add(kycData);

    res.json({
      success: true,
      message: 'KYC document uploaded successfully',
      document: kycData
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Simple KYC status without file upload
router.post('/verify', async (req, res) => {
  try {
    const { userId, documentType, documentNumber } = req.body;
    const db = getDB();

    const kycData = {
      userId,
      documentType,
      documentNumber,
      verifiedAt: new Date().toISOString(),
      status: 'verified'
    };

    await db.collection('kyc_documents').add(kycData);

    res.json({
      success: true,
      message: 'KYC verified successfully',
      document: kycData
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get KYC status
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const snapshot = await db.collection('kyc_documents')
      .where('userId', '==', userId)
      .get();

    const documents = snapshot.docs.map(doc => doc.data());

    res.json({
      success: true,
      documents,
      isVerified: documents.some(doc => doc.status === 'approved')
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;