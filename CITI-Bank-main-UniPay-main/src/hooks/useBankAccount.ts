import { useState, useEffect } from 'react';
import { collection, doc, onSnapshot, setDoc, updateDoc, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

interface BankAccount {
  userId: string;
  accountNumber: string;
  balance: number;
  upiId: string;
  hasDebitCard: boolean;
  hasCreditCard: boolean;
  debitCard?: {
    number: string;
    expiryDate: string;
    cvv: string;
    status: 'active' | 'blocked';
  };
  creditCard?: {
    number: string;
    expiryDate: string;
    cvv: string;
    limit: number;
    used: number;
    status: 'active' | 'blocked';
  };
  createdAt: Date;
}

export const useBankAccount = () => {
  const [account, setAccount] = useState<BankAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user?.uid || null);
      if (!user) {
        setAccount(null);
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = onSnapshot(
      doc(db, 'bankAccounts', currentUser),
      (doc) => {
        if (doc.exists()) {
          setAccount({ id: doc.id, ...doc.data() } as BankAccount);
        } else {
          setAccount(null);
        }
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const createAccount = async () => {
    if (!currentUser) return;

    const accountNumber = `UNIPAY${Date.now().toString().slice(-8)}`;
    const upiId = `sahilvarde17-1@oksbi`;

    const newAccount: BankAccount = {
      userId: currentUser,
      accountNumber,
      balance: 0,
      upiId,
      hasDebitCard: false,
      hasCreditCard: false,
      createdAt: new Date()
    };

    await setDoc(doc(db, 'bankAccounts', currentUser), newAccount);
  };

  const addMoney = async (amount: number) => {
    if (!currentUser || !account) return;

    await updateDoc(doc(db, 'bankAccounts', currentUser), {
      balance: account.balance + amount
    });
  };

  const applyForDebitCard = async () => {
    if (!currentUser || !account) return;

    const debitCard = {
      number: `4532${Math.random().toString().slice(2, 14)}`,
      expiryDate: `${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(new Date().getFullYear() + 5).slice(-2)}`,
      cvv: Math.floor(Math.random() * 900 + 100).toString(),
      status: 'active' as const
    };

    await updateDoc(doc(db, 'bankAccounts', currentUser), {
      hasDebitCard: true,
      debitCard
    });
  };

  const applyForCreditCard = async () => {
    if (!currentUser || !account) return;

    const creditCard = {
      number: `5555${Math.random().toString().slice(2, 14)}`,
      expiryDate: `${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(new Date().getFullYear() + 5).slice(-2)}`,
      cvv: Math.floor(Math.random() * 900 + 100).toString(),
      limit: 50000,
      used: 0,
      status: 'active' as const
    };

    await updateDoc(doc(db, 'bankAccounts', currentUser), {
      hasCreditCard: true,
      creditCard
    });
  };

  return {
    account,
    loading,
    createAccount,
    addMoney,
    applyForDebitCard,
    applyForCreditCard
  };
};