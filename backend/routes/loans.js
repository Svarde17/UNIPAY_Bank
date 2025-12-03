const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Get loan eligibility
router.get('/eligibility/:userId', async (req, res) => {
  try {
    res.json({
      success: true,
      eligible: true,
      maxAmount: 50000,
      interestRate: 12.5
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Apply for loan
router.post('/apply', async (req, res) => {
  try {
    console.log('Loan application request:', req.body);
    
    const { userId, amount, purpose, tenure, type, income, employment } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid amount is required'
      });
    }
    
    if (!type) {
      return res.status(400).json({
        success: false,
        error: 'Loan type is required'
      });
    }
    
    if (!tenure || isNaN(tenure) || tenure <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid tenure is required'
      });
    }

    const db = getDB();
    const loanId = `LOAN${Date.now()}`;
    
    const loanData = {
      loanId,
      userId,
      type,
      amount: parseFloat(amount),
      purpose: purpose || type,
      tenure: parseInt(tenure),
      income: income ? parseFloat(income) : null,
      employment: employment || null,
      interestRate: 12.5,
      status: 'pending',
      appliedAt: new Date().toISOString(),
      monthlyEMI: Math.round((parseFloat(amount) * (1 + 0.125)) / parseInt(tenure))
    };

    await db.collection('loans').doc(loanId).set(loanData);
    console.log('Loan saved successfully:', loanId, loanData);
    
    res.json({
      success: true,
      message: 'Loan application submitted successfully',
      loanId,
      data: loanData
    });
  } catch (error) {
    console.error('Loan application error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user loans
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();
    
    // Remove orderBy to avoid index requirement
    const loansSnapshot = await db.collection('loans')
      .where('userId', '==', userId)
      .get();
    
    const loans = loansSnapshot.docs.map(doc => doc.data())
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    
    res.json({
      success: true,
      loans
    });
  } catch (error) {
    console.error('Get loans error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin: Get all loans
router.get('/admin/all', async (req, res) => {
  try {
    console.log('Admin fetching all loans...');
    const db = getDB();
    const loansSnapshot = await db.collection('loans').get();
    const loans = loansSnapshot.docs.map(doc => {
      const data = doc.data();
      console.log('Loan found:', data.loanId, data.status);
      return data;
    }).sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    
    console.log(`Total loans found: ${loans.length}`);
    res.json({
      success: true,
      loans
    });
  } catch (error) {
    console.error('Get all loans error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin: Approve/Reject loan
router.post('/admin/update-status', async (req, res) => {
  try {
    const { loanId, status, remarks } = req.body;
    
    if (!loanId || !status) {
      return res.status(400).json({
        success: false,
        error: 'Loan ID and status are required'
      });
    }
    
    const db = getDB();
    const updateData = {
      status,
      updatedAt: new Date().toISOString(),
      remarks: remarks || null
    };
    
    if (status === 'approved') {
      updateData.approvedAt = new Date().toISOString();
    } else if (status === 'rejected') {
      updateData.rejectedAt = new Date().toISOString();
    }
    
    await db.collection('loans').doc(loanId).update(updateData);
    
    res.json({
      success: true,
      message: `Loan ${status} successfully`
    });
  } catch (error) {
    console.error('Update loan status error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Admin: Approve loan and credit amount
router.post('/admin/approve', async (req, res) => {
  try {
    const { loanId, status, remarks } = req.body;
    
    if (!loanId || !status) {
      return res.status(400).json({
        success: false,
        error: 'Loan ID and status are required'
      });
    }
    
    const db = getDB();
    
    // Get loan details
    const loanDoc = await db.collection('loans').doc(loanId).get();
    if (!loanDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Loan not found'
      });
    }
    
    const loanData = loanDoc.data();
    const updateData = {
      status,
      updatedAt: new Date().toISOString(),
      remarks: remarks || null
    };
    
    if (status === 'approved') {
      updateData.approvedAt = new Date().toISOString();
      
      // Credit loan amount to user's account
      const userDoc = await db.collection('users').doc(loanData.userId).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        const newBalance = (userData.balance || 0) + loanData.amount;
        
        await db.collection('users').doc(loanData.userId).update({
          balance: newBalance
        });
        
        // Create transaction record
        const transactionId = `TXN${Date.now()}`;
        await db.collection('transactions').doc(transactionId).set({
          transactionId,
          userId: loanData.userId,
          type: 'credit',
          amount: loanData.amount,
          description: `Loan disbursement - ${loanData.type} loan`,
          category: 'Loan',
          status: 'completed',
          paymentMethod: 'Loan Disbursement',
          createdAt: new Date().toISOString(),
          loanId: loanId
        });
      }
    } else if (status === 'rejected') {
      updateData.rejectedAt = new Date().toISOString();
    }
    
    await db.collection('loans').doc(loanId).update(updateData);
    
    res.json({
      success: true,
      message: `Loan ${status} successfully${status === 'approved' ? ' and amount credited to account' : ''}`
    });
  } catch (error) {
    console.error('Approve loan error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Test endpoint to verify Firebase connection
router.get('/test-firebase', async (req, res) => {
  try {
    const db = getDB();
    
    // Create a test loan
    const testLoanId = `TEST${Date.now()}`;
    const testLoan = {
      loanId: testLoanId,
      userId: 'test_user',
      type: 'personal',
      amount: 10000,
      tenure: 12,
      status: 'pending',
      appliedAt: new Date().toISOString()
    };
    
    await db.collection('loans').doc(testLoanId).set(testLoan);
    console.log('Test loan created:', testLoanId);
    
    // Fetch all loans
    const loansSnapshot = await db.collection('loans').get();
    const loans = loansSnapshot.docs.map(doc => doc.data());
    
    res.json({
      success: true,
      message: 'Firebase test successful',
      testLoanCreated: testLoan,
      totalLoans: loans.length,
      allLoans: loans
    });
  } catch (error) {
    console.error('Firebase test error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;