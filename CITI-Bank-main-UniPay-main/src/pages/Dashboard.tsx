
import React, { useState, useEffect } from 'react';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import StatsCard from '@/components/dashboard/StatsCard';
import AnalyticsCard from '@/components/dashboard/AnalyticsCard';
import AccountOverview from '@/components/dashboard/AccountOverview';
import PaymentsSection from '@/components/dashboard/PaymentsSection';
import EnhancedChatBot from '@/components/dashboard/EnhancedChatBot';
import ComprehensivePaymentModal from '@/components/payments/ComprehensivePaymentModal';
import EnhancedUPITransfer from '@/components/payments/EnhancedUPITransfer';
import WalletManager from '@/components/wallet/WalletManager';
import QuickPay from '@/components/payments/QuickPay';
import EnhancedCardPayment from '@/components/payments/EnhancedCardPayment';

import { 
  ArrowRight, 
  Plus, 
  TrendingUp, 
  Wallet, 
  CreditCard, 
  Activity, 
  Send,
  Zap,
  Smartphone,
  Building,
  PieChart,
  Target,
  Gift
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useRealTransactions } from '@/hooks/useRealTransactions';
import { useBankAccount } from '@/hooks/useBankAccount';
import { auth, db } from '@/firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';

const Dashboard = () => {
  const navigate = useNavigate();
  const userId = localStorage.getItem('userId') || null;
  const { transactions: hookTransactions, balance: realBalance, loading: transactionsLoading, addTransaction, refreshTransactions } = useRealTransactions();
  
  // Use userStats.recentTransactions for new users, hookTransactions for existing users
  const transactions = userId ? hookTransactions : [];
  const { account } = useBankAccount();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isUPIModalOpen, setIsUPIModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const [isCardPaymentOpen, setIsCardPaymentOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userBalance, setUserBalance] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [userStats, setUserStats] = useState({
    totalTransactions: 0,
    successRate: 100,
    totalSpending: 0,
    recentTransactions: []
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        // Clear localStorage when user is not authenticated
        localStorage.removeItem('userId');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        navigate('/login');
      } else {
        // Ensure userId is set when user is authenticated
        const storedUserId = localStorage.getItem('userId');
        if (!storedUserId && user.uid) {
          localStorage.setItem('userId', user.uid);
          localStorage.setItem('userEmail', user.email || '');
          localStorage.setItem('userName', user.displayName || user.email?.split('@')[0] || 'User');
        }
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Update account balance when transaction is made
  const handleTransaction = async (transaction: any) => {
    if (account && currentUser) {
      const newBalance = account.balance + transaction.amount;
      await updateDoc(doc(db, 'bankAccounts', currentUser.uid), {
        balance: newBalance
      });
    }
  };

  // Fetch user data function
  const fetchUserData = async () => {
    console.log('fetchUserData called with userId:', userId);
    
    // Try to get userId from current user if not in localStorage
    let actualUserId = userId;
    if (!actualUserId && currentUser) {
      actualUserId = currentUser.uid;
      localStorage.setItem('userId', actualUserId);
      localStorage.setItem('userEmail', currentUser.email || '');
      localStorage.setItem('userName', currentUser.displayName || currentUser.email?.split('@')[0] || 'User');
      console.log('Retrieved userId from currentUser:', actualUserId);
    }
    
    if (!actualUserId) {
      console.log('No userId available, setting default values');
      // New user - set default values
      setUserBalance(0);
      setWalletBalance(0);
      setUserStats({
        totalTransactions: 0,
        successRate: 100,
        totalSpending: 0,
        recentTransactions: []
      });
      return;
    }
    
    try {
      const response = await fetch(`http://localhost:5000/api/users/${actualUserId}`);
      const result = await response.json();
      console.log('Dashboard user data for', actualUserId, ':', result);
      if (result.success) {
        setUserBalance(result.user.balance || 0);
        setWalletBalance(result.user.walletBalance || 0);
        setUserStats({
          totalTransactions: result.user.totalTransactions || 0,
          successRate: result.user.successRate || 100,
          totalSpending: result.user.totalSpending || 0,
          recentTransactions: result.user.recentTransactions || []
        });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };
  
  // Fetch user data on component mount
  useEffect(() => {
    fetchUserData();
  }, [userId]);
  
  // Auto-refresh data every 10 seconds
  useEffect(() => {
    const interval = setInterval(fetchUserData, 10000);
    return () => clearInterval(interval);
  }, [userId]);

  // Use API data instead of calculated values
  const monthlySpending = userStats.totalSpending || 0;
  const pendingTransactions = 0; // From API if needed
  const successRate = (userStats.successRate || 100).toFixed(1);
  const totalTransactions = userStats.totalTransactions || 0;
  
  // Use recent transactions from API
  const displayTransactions = userStats.recentTransactions || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      
      <div className="container py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Account Balance"
            value={transactionsLoading ? "Loading..." : userBalance > 0 ? `₹${userBalance.toLocaleString()}` : "Add Money to Start"}
            change={{
              value: realBalance >= 0 ? "Available" : "Insufficient",
              percentage: "balance",
              positive: userBalance > 0
            }}
            icon={<Wallet size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
          <StatsCard
            title="Total Spending"
            value={`₹${monthlySpending.toLocaleString()}`}
            change={{
              value: `${totalTransactions} transactions`,
              percentage: "this month",
              positive: true
            }}
            icon={<CreditCard size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
          <StatsCard
            title="Transactions"
            value={totalTransactions.toString()}
            change={{
              value: `${pendingTransactions} pending`,
              percentage: "active",
              positive: pendingTransactions === 0
            }}
            icon={<Activity size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
          <StatsCard
            title="Success Rate"
            value={`${successRate}%`}
            change={{
              value: "Excellent",
              percentage: "performance",
              positive: true
            }}
            icon={<TrendingUp size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
        </div>

        {/* Quick Services */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-orange-600 to-orange-700 text-white cursor-pointer hover:shadow-lg transition-all" onClick={() => setIsQuickPayOpen(true)}>
            <CardContent className="p-6 text-center">
              <Zap className="h-12 w-12 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-1">Quick Pay</h3>
              <p className="text-orange-100 text-sm">Pay to Merchant Mobile</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-green-600 to-green-700 text-white cursor-pointer hover:shadow-lg transition-all" onClick={() => navigate('/services')}>
            <CardContent className="p-6 text-center">
              <Smartphone className="h-12 w-12 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-1">Recharges</h3>
              <p className="text-green-100 text-sm">Mobile, DTH & Data Cards</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-purple-600 to-purple-700 text-white cursor-pointer hover:shadow-lg transition-all" onClick={() => navigate('/loans')}>
            <CardContent className="p-6 text-center">
              <Building className="h-12 w-12 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-1">Loans & Credit</h3>
              <p className="text-purple-100 text-sm">Personal, Home & Car Loans</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white cursor-pointer hover:shadow-lg transition-all" onClick={() => setIsCardPaymentOpen(true)}>
            <CardContent className="p-6 text-center">
              <CreditCard className="h-12 w-12 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-1">Card Payment</h3>
              <p className="text-blue-100 text-sm">Credit & Debit Cards</p>
            </CardContent>
          </Card>
        </div>


        
        {/* Payments Section */}
        <PaymentsSection />
        
        {/* Account Overview Section */}
        <AccountOverview />
        
        {/* Recent Transactions Summary */}
        <Card className="mb-8 bg-white/80 backdrop-blur-sm border border-gray-200/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                Recent Transactions
              </CardTitle>
              <Button
                onClick={() => navigate('/transactions')}
                variant="outline"
                className="flex items-center gap-2 hover:bg-blue-50"
              >
                View All
                <ArrowRight size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {displayTransactions.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Activity className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
                <p className="text-gray-500 mb-4">Start by making your first payment!</p>
                <Button 
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  Make Payment
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {displayTransactions.slice(0, 5).map((transaction) => {
                  const isCredit = transaction.type === 'credit';
                  const transactionDate = transaction.createdAt ? new Date(transaction.createdAt) : new Date();
                  
                  return (
                    <div key={transaction.transactionId || transaction.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          isCredit ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          {isCredit ? '↗️' : '↙️'}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{transaction.description}</div>
                          <div className="text-sm text-gray-500">{transaction.category || 'Transaction'}</div>
                          <div className="text-xs text-gray-400">
                            {transactionDate.toLocaleDateString()} {transactionDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-bold text-lg ${
                          isCredit ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {isCredit ? '+' : '-'}₹{Math.abs(transaction.amount).toLocaleString()}
                        </div>
                        <Badge 
                          variant={transaction.status === 'completed' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {transaction.status === 'completed' ? 'Completed' : transaction.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
                {displayTransactions.length > 5 && (
                  <div className="text-center pt-4">
                    <Button variant="link" onClick={() => navigate('/transactions')} className="text-blue-600">
                      View {displayTransactions.length - 5} more transactions →
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Analytics Card Section */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-lg border border-gray-200/50 shadow-lg">
            <AnalyticsCard />
          </div>
        </div>
      </div>
      
      {/* Enhanced UPI Transfer Modal */}
      <EnhancedUPITransfer 
        open={isUPIModalOpen} 
        onClose={() => setIsUPIModalOpen(false)}
        userBalance={userBalance}
        userId={userId}
        onTransactionComplete={(transaction) => {
          addTransaction(transaction);
          setUserBalance(prev => prev - transaction.amount);
          setTimeout(() => refreshTransactions(), 1000);
        }}
      />
      
      {/* Wallet Manager Modal */}
      <WalletManager 
        open={isWalletModalOpen} 
        onClose={() => setIsWalletModalOpen(false)}
        userId={userId}
        userBalance={userBalance}
        walletBalance={walletBalance}
        onBalanceUpdate={(newBalance, newWalletBalance) => {
          setUserBalance(newBalance);
          setWalletBalance(newWalletBalance);
          setTimeout(() => refreshTransactions(), 1000);
        }}
      />
      
      {/* Quick Pay Modal */}
      <QuickPay 
        open={isQuickPayOpen} 
        onClose={() => setIsQuickPayOpen(false)}
        userId={userId}
        userBalance={userBalance}
        onTransactionComplete={(transaction) => {
          addTransaction(transaction);
          setUserBalance(prev => prev - transaction.amount);
          setTimeout(() => refreshTransactions(), 1000);
        }}
      />
      
      {/* Comprehensive Payment Modal */}
      <ComprehensivePaymentModal 
        open={isPaymentModalOpen} 
        onClose={() => setIsPaymentModalOpen(false)}
        onTransaction={handleTransaction}
      />
      
      {/* Enhanced Card Payment Modal */}
      <EnhancedCardPayment 
        open={isCardPaymentOpen} 
        onClose={() => setIsCardPaymentOpen(false)}
        userId={userId}
        onTransactionComplete={(transaction) => {
          addTransaction(transaction);
          setUserBalance(prev => prev - transaction.amount);
          setTimeout(() => refreshTransactions(), 1000);
        }}
      />
      
      {/* Enhanced Chat Bot */}
      <EnhancedChatBot />
    </div>
  );
};

export default Dashboard;