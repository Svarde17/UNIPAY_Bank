import { useState, useEffect } from 'react';
import { RazorpayService, Transaction } from '@/services/razorpayService';
import { auth, db } from '@/firebase/firebaseConfig';
import { doc, updateDoc, getDoc } from 'firebase/firestore';

export const useRealTransactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const razorpayService = RazorpayService.getInstance();
  const currentUser = auth.currentUser;

  useEffect(() => {
    loadTransactions();
    loadBalance();
    
    const handleTransactionUpdate = (transaction: Transaction) => {
      setTransactions(prev => {
        const updated = prev.filter(t => t.id !== transaction.id);
        return [transaction, ...updated];
      });
      
      if (transaction.status === 'paid') {
        updateBalance(-transaction.amount);
      }
    };

    razorpayService.addTransactionListener(handleTransactionUpdate);
    return () => razorpayService.removeTransactionListener(handleTransactionUpdate);
  }, []);

  const loadTransactions = async () => {
    try {
      let userId = localStorage.getItem('userId');
      
      // Fallback to currentUser if userId not in localStorage
      if (!userId && currentUser) {
        userId = currentUser.uid;
        localStorage.setItem('userId', userId);
        localStorage.setItem('userEmail', currentUser.email || '');
        localStorage.setItem('userName', currentUser.displayName || currentUser.email?.split('@')[0] || 'User');
      }
      
      // If no userId, new user has no transactions
      if (!userId) {
        setTransactions([]);
        console.log('Transactions loaded: 0 (new user)');
        setLoading(false);
        return;
      }
      
      const response = await fetch(`http://localhost:5000/api/transactions/user/${userId}`);
      const result = await response.json();
      
      if (result.success) {
        setTransactions(result.transactions);
        console.log('Transactions loaded for user', userId, ':', result.transactions.length);
      } else {
        setTransactions([]);
      }
    } catch (error) {
      console.error('Error loading transactions:', error);
      setTransactions([]);
    }
    setLoading(false);
  };

  const loadBalance = async () => {
    if (!currentUser) return;
    
    try {
      const accountDoc = await getDoc(doc(db, 'bankAccounts', currentUser.uid));
      if (accountDoc.exists()) {
        setBalance(accountDoc.data().balance || 50000); // Default balance
      } else {
        setBalance(50000); // Default balance for new users
      }
    } catch (error) {
      console.error('Error loading balance:', error);
      setBalance(50000);
    }
  };

  const updateBalance = async (amount: number) => {
    if (!currentUser) return;
    
    const newBalance = balance + amount;
    setBalance(newBalance);
    
    try {
      await updateDoc(doc(db, 'bankAccounts', currentUser.uid), {
        balance: newBalance
      });
    } catch (error) {
      console.error('Error updating balance:', error);
    }
  };

  const addTransaction = (transaction: any) => {
    setTransactions(prev => [transaction, ...prev]);
    loadTransactions(); // Refresh from backend
  };

  const refreshTransactions = () => {
    loadTransactions();
  };

  return {
    transactions,
    balance,
    loading,
    addTransaction,
    updateBalance,
    refreshTransactions
  };
};