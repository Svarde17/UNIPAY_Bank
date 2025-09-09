
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, Wallet, Plus, QrCode } from 'lucide-react';
import { useBankAccount } from '@/hooks/useBankAccount';
import CardManagement from './CardManagement';
import UPIScanner from './UPIScanner';

const AccountOverview: React.FC = () => {
  const { account, loading, createAccount } = useBankAccount();
  const [showUPIScanner, setShowUPIScanner] = useState(false);

  if (loading) {
    return (
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Account Overview</h2>
        <div className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Account Overview</h2>
        <Card className="p-8 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wallet className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Create Your UniPay Account</h3>
          <p className="text-gray-600 mb-6">Get started with digital banking and instant payments</p>
          <Button onClick={createAccount} size="lg">
            <Plus className="h-4 w-4 mr-2" />
            Create Account
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mb-8 space-y-8">
      <div>
        <h2 className="text-2xl font-semibold mb-4">Account Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Main Account */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Wallet className="h-6 w-6 text-blue-600" />
                  <h3 className="font-semibold">UniPay Savings</h3>
                </div>
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  Primary
                </span>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Current Balance</span>
                  <span className="font-bold text-xl text-green-600">
                    ₹{account.balance.toLocaleString()}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">Account Number</span>
                  <span className="font-mono text-sm">{account.accountNumber}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600 text-sm">UPI ID</span>
                  <span className="font-mono text-sm">{account.upiId}</span>
                </div>
                
                <Button 
                  onClick={() => setShowUPIScanner(true)}
                  className="w-full mt-4"
                  variant="outline"
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Add Money
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Cards Summary */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <CreditCard className="h-6 w-6 text-purple-600" />
                <h3 className="font-semibold">Cards</h3>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Debit Card</span>
                  <span className={`text-sm font-medium ${
                    account.hasDebitCard ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {account.hasDebitCard ? 'Active' : 'Not Applied'}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Credit Card</span>
                  <span className={`text-sm font-medium ${
                    account.hasCreditCard ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {account.hasCreditCard ? 'Active' : 'Not Applied'}
                  </span>
                </div>
                
                {account.hasCreditCard && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-sm">Available Limit</span>
                    <span className="text-sm font-medium text-blue-600">
                      ₹{((account.creditCard?.limit || 0) - (account.creditCard?.used || 0)).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <CardManagement />
      
      <UPIScanner 
        open={showUPIScanner} 
        onClose={() => setShowUPIScanner(false)} 
      />
    </div>
  );
};

export default AccountOverview;