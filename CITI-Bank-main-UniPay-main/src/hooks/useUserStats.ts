import { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db, auth } from '../firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

interface UserStats {
  totalUsers: number;
  totalTransactions: number;
  totalVolume: number;
  userTransactions: number;
  userBalance: number;
  loading: boolean;
}

export const useUserStats = () => {
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    totalTransactions: 0,
    totalVolume: 0,
    userTransactions: 0,
    userBalance: 0,
    loading: true
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get total users count
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const totalUsers = usersSnapshot.size;

        // Get all transactions
        const transactionsSnapshot = await getDocs(collection(db, 'payments'));
        const allTransactions = transactionsSnapshot.docs.map(doc => doc.data());
        
        const totalTransactions = allTransactions.length;
        const totalVolume = allTransactions.reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);

        // Get current user's data
        const currentUser = auth.currentUser;
        let userTransactions = 0;
        let userBalance = 5000; // Starting balance

        if (currentUser) {
          const userTxs = allTransactions.filter(tx => tx.userId === currentUser.uid);
          userTransactions = userTxs.length;
          userBalance = userTxs.reduce((balance, tx) => balance + (Number(tx.amount) || 0), 5000);
        }

        setStats({
          totalUsers,
          totalTransactions,
          totalVolume,
          userTransactions,
          userBalance: userTxs.reduce((balance, tx) => balance + tx.amount, 0), // Real balance calculation
          loading: false
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
        setStats(prev => ({ ...prev, loading: false }));
      }
    };

    const unsubscribe = onAuthStateChanged(auth, () => {
      fetchStats();
    });

    return () => unsubscribe();
  }, []);

  return stats;
};