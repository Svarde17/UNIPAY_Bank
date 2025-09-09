import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, where, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase/firebaseConfig';
import { Transaction } from '@/types/transaction';
import { onAuthStateChanged } from 'firebase/auth';

export const useTransactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  const addTransaction = async (transaction: Omit<Transaction, 'id'>) => {
    if (!currentUser) return;
    
    try {
      await addDoc(collection(db, 'payments'), {
        ...transaction,
        userId: currentUser,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      console.error('Error adding transaction:', error);
      throw error;
    }
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    try {
      await updateDoc(doc(db, 'payments', id), updates);
    } catch (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user?.uid || null);
      if (!user) {
        setTransactions([]);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Filter by current user only (no orderBy to avoid index requirement)
      const q = query(
        collection(db, 'payments'),
        where('userId', '==', currentUser)
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const txs: Transaction[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            const amountNum = Number(data.amount);

            return {
              id: doc.id,
              date: data.timestamp
                ? data.timestamp.toDate().toISOString().split('T')[0]
                : data.date || new Date().toISOString().split('T')[0],
              time: data.time || new Date().toLocaleTimeString(),
              description: data.description || '',
              merchant: data.merchant || data.merchantName || '',
              merchantName: data.merchantName || data.merchant || '',
              amount: isNaN(amountNum) ? 0 : amountNum,
              category: data.category || 'General',
              status: data.status || 'Completed',
              type: data.type || 'Payment',
              reference: data.reference || `REF${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
              location: data.location || 'Online',
              notes: data.notes || '',
              scheduledDate: data.scheduledDate,
              paymentMethod: data.paymentMethod,
              tags: data.tags || []
            };
          });

          // Sort by timestamp in JavaScript to avoid Firestore index requirement
          const sortedTxs = txs.sort((a, b) => {
            const dateA = new Date(a.date + ' ' + a.time);
            const dateB = new Date(b.date + ' ' + b.time);
            return dateB.getTime() - dateA.getTime();
          });

          console.log('Transactions loaded:', sortedTxs.length);
          setTransactions(sortedTxs);
          setLoading(false);
        },
        (err) => {
          console.error('Firestore error:', err);
          setError(err);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error('Query setup error:', err);
      setError(err as Error);
      setLoading(false);
    }
  }, [currentUser]);

  return { transactions, loading, error, addTransaction, updateTransaction };
};
