import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Smartphone, Clock, Download
} from 'lucide-react';

import { TransactionModal } from '@/components/transactions/TransactionModal';
import { ScheduleTransactionModal } from '@/components/transactions/ScheduleTransactionModal';
import { PaymentMethodModal } from '@/components/transactions/PaymentMethodModal';
import { useTransactions } from '@/hooks/useTransactions';
import { generateTransactionPDF } from '@/utils/pdfGenerator';
import { Transaction } from '@/types/transaction';

const Transactions = () => {
  const navigate = useNavigate();
  const {
    transactions,
    addTransaction,
    updateTransaction,
    loading
  } = useTransactions();

  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const handleDownloadPDF = (transaction: Transaction) => {
    generateTransactionPDF(transaction);
  };

  const handleSimulateTransaction = async () => {
    const mockTransactions = [
      {
        merchant: 'Amazon India',
        amount: -1299.99,
        type: 'Purchase',
        category: 'Shopping',
        description: 'Online Shopping - Electronics'
      },
      {
        merchant: 'Starbucks',
        amount: -450.00,
        type: 'Payment',
        category: 'Food & Dining',
        description: 'Coffee Purchase'
      },
      {
        merchant: 'Salary Credit',
        amount: 75000.00,
        type: 'Income',
        category: 'Salary',
        description: 'Monthly Salary Deposit'
      }
    ];

    const randomTransaction = mockTransactions[Math.floor(Math.random() * mockTransactions.length)];

    const newTransaction = {
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString(),
      merchant: randomTransaction.merchant,
      amount: randomTransaction.amount,
      category: randomTransaction.category,
      description: randomTransaction.description,
      status: 'Completed',
      type: randomTransaction.type,
      reference: `REF${Math.random().toString(36).substring(2, 15).toUpperCase()}`,
      location: 'Online'
    };

    await addTransaction(newTransaction);
  };

  const filterTransactions = (tab: string) => {
    switch (tab) {
      case 'completed':
        return transactions.filter(t => t.status === 'Completed');
      case 'scheduled':
        return transactions.filter(t => t.status === 'Scheduled');
      case 'payment':
        return transactions.filter(t => t.type === 'Payment');
      case 'transfer':
        return transactions.filter(t => t.type === 'Transfer');
      case 'all':
      default:
        return transactions;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="container py-4 px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
                <ArrowLeft size={20} />
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold">Transactions</h1>
                <p className="text-sm sm:text-base text-gray-600">Manage your payments and transfers</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsPaymentModalOpen(true)} className="flex-1 sm:flex-none">
                <Smartphone size={16} className="mr-2" />
                <span className="hidden sm:inline">Quick Pay</span>
                <span className="sm:hidden">Pay</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIsScheduleModalOpen(true)} className="flex-1 sm:flex-none">
                <Clock size={16} className="mr-2" />
                <span className="hidden sm:inline">Schedule</span>
                <span className="sm:hidden">Schedule</span>
              </Button>
              <Button size="sm" onClick={handleSimulateTransaction} className="flex-1 sm:flex-none">
                <span className="hidden sm:inline">Refresh transaction</span>
                <span className="sm:hidden">Refresh</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Security Banner */}
      <div className="bg-green-50 border-b border-green-200">
        <div className="container py-2 px-4 sm:px-6">
          <div className="flex items-center justify-center gap-2 text-green-800 text-xs sm:text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-center">🔒 All data is encrypted and follows RBI compliance guidelines</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container py-4 sm:py-8 px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg sm:text-xl font-medium text-gray-600">Total Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{transactions.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg sm:text-xl font-medium text-gray-600">This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-green-600">
                ₹{Math.abs(transactions
                  .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0))
                  .toLocaleString()}
              </div>
            </CardContent>
          </Card>

          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg sm:text-xl font-medium text-gray-600">Revenue Simulation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-purple-600">₹10,000</div>
              <p className="text-xs text-gray-500">Cross-sell revenue (Demo)</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5">
                <TabsTrigger value="all" className="text-xs sm:text-sm">All</TabsTrigger>
                <TabsTrigger value="completed" className="text-xs sm:text-sm">Done</TabsTrigger>
                <TabsTrigger value="scheduled" className="text-xs sm:text-sm">Scheduled</TabsTrigger>
                <TabsTrigger value="payment" className="text-xs sm:text-sm hidden sm:block">Payments</TabsTrigger>
                <TabsTrigger value="transfer" className="text-xs sm:text-sm hidden sm:block">Transfers</TabsTrigger>
              </TabsList>

              {['all', 'completed', 'scheduled', 'payment', 'transfer'].map(tab => (
                <TabsContent key={tab} value={tab} className="mt-4">
                  <div className="space-y-4">
                    {loading ? (
                      <div className="text-center py-8 text-gray-500">Loading transactions...</div>
                    ) : filterTransactions(tab).length === 0 ? (
                      <div className="text-center py-8 text-gray-500">No transactions found</div>
                    ) : (
                      filterTransactions(tab).map(transaction => (
                        <div
                          key={transaction.id}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer gap-3 sm:gap-4"
                          onClick={() => {
                            setSelectedTransaction(transaction);
                            setIsTransactionModalOpen(true);
                          }}
                        >
                          <div className="flex items-center gap-3 sm:gap-4 flex-1">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                              💸
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm sm:text-base truncate">{transaction.description}</div>
                              <div className="text-xs sm:text-sm text-gray-500 truncate">{transaction.merchant}</div>
                              <div className="text-xs text-gray-400">
                                {new Date(transaction.date).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end sm:text-right gap-2">
                            <div className={`font-medium text-sm sm:text-base ${transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {transaction.amount >= 0 ? '+' : '-'}₹{Math.abs(transaction.amount).toLocaleString()}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  transaction.status === 'Completed'
                                    ? 'default'
                                    : transaction.status === 'Pending'
                                    ? 'secondary'
                                    : 'outline'
                                }
                                className="text-xs"
                              >
                                {transaction.status}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadPDF(transaction);
                                }}
                                className="h-8 w-8 p-0"
                              >
                                <Download size={14} />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <TransactionModal
        transaction={selectedTransaction}
        open={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        onDownloadPDF={handleDownloadPDF}
      />

      <ScheduleTransactionModal
        open={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSchedule={addTransaction}
      />

      <PaymentMethodModal
        open={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onTransaction={() => {}} // Firestore handles real-time updates
      />
    </div>
  );
};

export default Transactions;
