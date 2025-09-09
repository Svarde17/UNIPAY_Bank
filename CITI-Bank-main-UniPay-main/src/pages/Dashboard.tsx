
import React, { useState, useEffect } from 'react';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import StatsCard from '@/components/dashboard/StatsCard';
import AnalyticsCard from '@/components/dashboard/AnalyticsCard';
import AccountOverview from '@/components/dashboard/AccountOverview';
import PaymentsSection from '@/components/dashboard/PaymentsSection';
import ChatBot from '@/components/dashboard/ChatBot';
import EnhancedPaymentModal from '@/components/payments/EnhancedPaymentModal';

import { ArrowRight, Plus, TrendingUp, Wallet, CreditCard, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useTransactions } from '@/hooks/useTransactions';
import { useBankAccount } from '@/hooks/useBankAccount';
import { auth, db } from '@/firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';

const Dashboard = () => {
  const navigate = useNavigate();
  const { transactions, loading, addTransaction } = useTransactions();
  const { account } = useBankAccount();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        navigate('/login');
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

  // Use account balance instead of calculated balance
  const realBalance = account?.balance || 0;
  const monthlySpending = transactions.filter(tx => tx.amount < 0).reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  const pendingTransactions = transactions.filter(tx => tx.status === 'Pending').length;
  const successRate = transactions.length > 0 ? ((transactions.filter(tx => tx.status === 'Completed').length / transactions.length) * 100).toFixed(1) : '100.0';

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      
      <div className="container py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Account Balance"
            value={loading ? "Loading..." : `₹${realBalance.toLocaleString()}`}
            change={{
              value: realBalance >= 0 ? "Available" : "Insufficient",
              percentage: "balance",
              positive: realBalance >= 0
            }}
            icon={<Wallet size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
          <StatsCard
            title="Total Spending"
            value={`₹${monthlySpending.toLocaleString()}`}
            change={{
              value: `${transactions.length} transactions`,
              percentage: "this month",
              positive: true
            }}
            icon={<CreditCard size={24} />}
            className="bg-white border border-gray-200 shadow-sm"
          />
          <StatsCard
            title="Transactions"
            value={transactions.length.toString()}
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

        {/* Quick Actions */}
        <Card className="mb-8 bg-white border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button 
                onClick={() => setIsPaymentModalOpen(true)}
                className="h-20 flex-col gap-2 bg-primary hover:bg-primary/90"
              >
                <Plus size={20} />
                Quick Pay
              </Button>
              <Button 
                variant="outline" 
                onClick={() => navigate('/netbanking')}
                className="h-20 flex-col gap-2 border-2 hover:bg-blue-50"
              >
                <CreditCard size={20} />
                Net Banking
              </Button>
              <Button 
                variant="outline" 
                onClick={() => navigate('/transactions')}
                className="h-20 flex-col gap-2 border-2 hover:bg-green-50"
              >
                <Activity size={20} />
                Transactions
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex-col gap-2 border-2 hover:bg-purple-50"
              >
                <Wallet size={20} />
                Wallet
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Payments Section */}
        <PaymentsSection />
        
        {/* Account Overview Section */}
        <AccountOverview />
        
        {/* Recent Transactions Summary */}
        <Card className="mb-8 bg-white border border-gray-200 shadow-sm">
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
            {transactions.length === 0 ? (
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
                {transactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        transaction.amount >= 0 ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {transaction.amount >= 0 ? '↗️' : '↙️'}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{transaction.description}</div>
                        <div className="text-sm text-gray-500">{transaction.merchant || transaction.merchantName}</div>
                        <div className="text-xs text-gray-400">{new Date(transaction.date).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold text-lg ${
                        transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.amount >= 0 ? '+' : ''}₹{Math.abs(transaction.amount).toLocaleString()}
                      </div>
                      <Badge 
                        variant={transaction.status === 'Completed' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}
                {transactions.length > 5 && (
                  <div className="text-center pt-4">
                    <Button variant="link" onClick={() => navigate('/transactions')} className="text-blue-600">
                      View {transactions.length - 5} more transactions →
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Analytics Card Section */}
        <div className="mb-8">
          <AnalyticsCard />
        </div>
      </div>
      
      {/* Enhanced Payment Modal */}
      <EnhancedPaymentModal 
        open={isPaymentModalOpen} 
        onClose={() => setIsPaymentModalOpen(false)}
        onTransaction={handleTransaction}
      />
      
      {/* Chat Bot */}
      <ChatBot />
    </div>
  );
};

export default Dashboard;