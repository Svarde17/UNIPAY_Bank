import { useState, useEffect } from 'react';
import { auth } from '@/firebase/firebaseConfig';

export const useBackendBalance = () => {
  const [balance, setBalance] = useState(50000);
  const [loading, setLoading] = useState(true);
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (currentUser) {
      loadUserProfile();
    }
  }, [currentUser]);

  const loadUserProfile = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/user/${currentUser?.uid}`);
      const data = await response.json();
      
      if (data.success) {
        setBalance(data.profile.balance);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBalance = async (amount: number, type: 'debit' | 'credit') => {
    try {
      const response = await fetch(`http://localhost:5000/api/user/${currentUser?.uid}/balance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amount, type })
      });

      const data = await response.json();
      
      if (data.success) {
        setBalance(data.profile.balance);
        return data.profile.balance;
      }
    } catch (error) {
      console.error('Error updating balance:', error);
    }
    return balance;
  };

  const refreshBalance = () => {
    if (currentUser) {
      loadUserProfile();
    }
  };

  return {
    balance,
    loading,
    updateBalance,
    refreshBalance
  };
};