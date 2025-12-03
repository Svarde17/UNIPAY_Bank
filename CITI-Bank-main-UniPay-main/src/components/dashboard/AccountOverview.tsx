
// import React, { useState } from 'react'; 
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, Wallet, Plus, QrCode, Eye, EyeOff } from 'lucide-react';
import { useBankAccount } from '@/hooks/useBankAccount';
import { useState, useEffect } from 'react';
import CardManagement from './CardManagement';
import UPIScanner from './UPIScanner';
import { useToast } from '@/hooks/use-toast';

const AccountOverview: React.FC = () => {
  const { account: firebaseAccount, loading: firebaseLoading, createAccount, applyForDebitCard, applyForCreditCard } = useBankAccount();
  const [showUPIScanner, setShowUPIScanner] = useState(false);
  const [backendAccount, setBackendAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDebitDetails, setShowDebitDetails] = useState(false);
  const [showCreditDetails, setShowCreditDetails] = useState(false);
  const userId = localStorage.getItem('userId') || null;
  const { toast } = useToast();
  
  // Fetch account data from backend API
  const fetchAccountData = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}`);
      const result = await response.json();
      if (result.success) {
        setBackendAccount({
          balance: result.user.balance || 0,
          accountNumber: result.user.accountNumber || 'UNIPAY25595529',
          upiId: result.user.upiId || 'sahilvarde17-1@oksbi',
          hasDebitCard: result.user.hasDebitCard || false,
          hasCreditCard: result.user.hasCreditCard || false,
          debitCard: result.user.debitCard || null,
          creditCard: result.user.creditCard || null
        });
      }
    } catch (error) {
      console.error('Error fetching account data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchAccountData();
  }, [userId]);
  
  // Handle account creation
  const handleCreateAccount = () => {
    console.log('Create Account clicked, userId:', userId);
    setShowUPIScanner(true); // This will trigger MPIN setup for new users
  };
  
  // Refresh data when UPI scanner closes
  const handleUPIScannerClose = () => {
    setShowUPIScanner(false);
    fetchAccountData(); // Refresh account data
  };
  
  // Use backend account data instead of Firebase
  const account = backendAccount || firebaseAccount;

  if (loading) {
    return (
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Account Overview</h2>
        <div className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
      </div>
    );
  }

  if (!account) {
    console.log('No account found, userId:', userId, 'backendAccount:', backendAccount, 'firebaseAccount:', firebaseAccount);
    return (
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Account Overview</h2>
        <Card className="p-8 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wallet className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Create Your UniPay Account</h3>
          <p className="text-gray-600 mb-6">Get started with digital banking and instant payments</p>
          <Button onClick={handleCreateAccount} size="lg">
            <Plus className="h-4 w-4 mr-2" />
            Create Account
          </Button>
        </Card>
        
        <UPIScanner 
          open={showUPIScanner} 
          onClose={handleUPIScannerClose} 
        />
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
              
              {!account.hasDebitCard && !account.hasCreditCard ? (
                <div className="space-y-3">
                  <Button 
                    onClick={async () => {
                      try {
                        const response = await fetch(`http://localhost:5000/api/cards/apply-debit/${userId}`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' }
                        });
                        const result = await response.json();
                        if (result.success) {
                          toast({ title: "Debit Card Applied!", description: "Your debit card has been issued instantly" });
                          fetchAccountData();
                        } else {
                          throw new Error(result.error);
                        }
                      } catch (error) {
                        toast({ title: "Application Failed", description: "Please try again", variant: "destructive" });
                      }
                    }}
                    size="sm" 
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Apply Debit Card
                  </Button>
                  <Button 
                    onClick={async () => {
                      try {
                        const response = await fetch(`http://localhost:5000/api/cards/apply-credit/${userId}`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' }
                        });
                        const result = await response.json();
                        if (result.success) {
                          toast({ title: "Credit Card Applied!", description: "Your credit card has been approved with ₹50,000 limit" });
                          fetchAccountData();
                        } else {
                          throw new Error(result.error);
                        }
                      } catch (error) {
                        toast({ title: "Application Failed", description: "Please try again", variant: "destructive" });
                      }
                    }}
                    size="sm" 
                    className="w-full"
                    variant="outline"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Apply Credit Card
                  </Button>
                </div>
              ) : (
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
                        ₹{((account.creditCard?.limit || 50000) - (account.creditCard?.used || 0)).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Beautiful Card Designs */}
      {(account.hasDebitCard || account.hasCreditCard) && (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold">Your Cards</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Debit Card */}
            {account.hasDebitCard && (
              <Card>
                <CardContent className="p-6">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 rounded-lg">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm opacity-80">UNIPAY DEBIT</span>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded-full">Active</span>
                    </div>
                    <div className="font-mono text-lg mb-2">
                      {showDebitDetails ? (account.debitCard?.number || '4532123456781234') : `**** **** **** ${(account.debitCard?.number || '4532123456781234').slice(-4)}`}
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-xs opacity-80">VALID THRU</div>
                        <div className="font-mono">{account.debitCard?.expiryDate || '12/29'}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-80">CVV</div>
                        <div className="font-mono">{showDebitDetails ? (account.debitCard?.cvv || '123') : '***'}</div>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDebitDetails(!showDebitDetails)}
                    className="mt-3"
                  >
                    {showDebitDetails ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                    {showDebitDetails ? 'Hide' : 'Show'} Details
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Credit Card */}
            {account.hasCreditCard && (
              <Card>
                <CardContent className="p-6">
                  <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white p-4 rounded-lg">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm opacity-80">UNIPAY CREDIT</span>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded-full">Active</span>
                    </div>
                    <div className="font-mono text-lg mb-2">
                      {showCreditDetails ? (account.creditCard?.number || '5555123456785678') : `**** **** **** ${(account.creditCard?.number || '5555123456785678').slice(-4)}`}
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-xs opacity-80">VALID THRU</div>
                        <div className="font-mono">{account.creditCard?.expiryDate || '12/29'}</div>
                      </div>
                      <div>
                        <div className="text-xs opacity-80">CVV</div>
                        <div className="font-mono">{showCreditDetails ? (account.creditCard?.cvv || '456') : '***'}</div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm mt-3 mb-2">
                    <span>Available Limit:</span>
                    <span className="font-medium">₹{((account.creditCard?.limit || 50000) - (account.creditCard?.used || 0)).toLocaleString()}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCreditDetails(!showCreditDetails)}
                  >
                    {showCreditDetails ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                    {showCreditDetails ? 'Hide' : 'Show'} Details
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
      
      <UPIScanner 
        open={showUPIScanner} 
        onClose={handleUPIScannerClose} 
      />
    </div>
  );
};

export default AccountOverview;