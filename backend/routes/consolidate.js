const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Consolidate accounts by email
router.post('/accounts', async (req, res) => {
  try {
    const { email } = req.body;
    const db = getDB();
    
    // Find all accounts with this email
    const accountsQuery = await db.collection('users')
      .where('email', '==', email)
      .get();
    
    if (accountsQuery.empty) {
      return res.status(404).json({ success: false, error: 'No accounts found' });
    }
    
    const accounts = accountsQuery.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log(`Found ${accounts.length} accounts for ${email}`);
    
    // Find account with highest balance
    const primaryAccount = accounts.reduce((max, account) => 
      (account.balance || 0) > (max.balance || 0) ? account : max
    );
    
    // Collect all transactions from all accounts
    let allTransactions = [];
    let totalBalance = 0;
    
    for (const account of accounts) {
      totalBalance += account.balance || 0;
      
      // Get transactions for this account
      const transactionsQuery = await db.collection('transactions')
        .where('userId', '==', account.id)
        .get();
      
      const transactions = transactionsQuery.docs.map(doc => doc.data());
      allTransactions = [...allTransactions, ...transactions];
    }
    
    // Update primary account with consolidated data
    await db.collection('users').doc(primaryAccount.id).set({
      ...primaryAccount,
      balance: totalBalance,
      consolidatedAt: new Date().toISOString(),
      consolidatedAccounts: accounts.map(a => a.id)
    }, { merge: true });
    
    // Update all transactions to point to primary account
    for (const transaction of allTransactions) {
      if (transaction.userId !== primaryAccount.id) {
        await db.collection('transactions').doc(transaction.transactionId).set({
          ...transaction,
          userId: primaryAccount.id,
          consolidatedFrom: transaction.userId
        }, { merge: true });
      }
    }
    
    console.log(`✅ Consolidated ${accounts.length} accounts into ${primaryAccount.id}`);
    console.log(`💰 Total balance: ${totalBalance}`);
    console.log(`📋 Total transactions: ${allTransactions.length}`);
    
    res.json({
      success: true,
      primaryAccountId: primaryAccount.id,
      consolidatedBalance: totalBalance,
      totalTransactions: allTransactions.length,
      message: `Successfully consolidated ${accounts.length} accounts`
    });
    
  } catch (error) {
    console.error('Consolidation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;