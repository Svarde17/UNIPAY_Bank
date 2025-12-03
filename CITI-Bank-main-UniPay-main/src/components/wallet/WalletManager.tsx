import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { 
  Wallet, 
  Plus, 
  CreditCard, 
  Smartphone, 
  Building2, 
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle,
  TrendingUp,
  Eye,
  EyeOff
} from 'lucide-react';

interface WalletManagerProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userBalance: number;
  walletBalance: number;
  onBalanceUpdate: (newBalance: number, newWalletBalance: number) => void;
}

const WalletManager: React.FC<WalletManagerProps> = ({
  open,
  onClose,
  userId,
  userBalance,
  walletBalance,
  onBalanceUpdate
}) => {
  const [activeTab, setActiveTab] = useState('add-money');
  const [addMoneyAmount, setAddMoneyAmount] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('card');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState([]);

  const paymentMethods = [
    { id: 'card', name: 'Debit/Credit Card', icon: CreditCard, fee: 0 },
    { id: 'netbanking', name: 'Net Banking', icon: Building2, fee: 0 },
    { id: 'upi', name: 'UPI', icon: Smartphone, fee: 0 }
  ];

  const quickAmounts = [500, 1000, 2000, 5000, 10000];

  useEffect(() => {
    if (open) {
      fetchRecentTransactions();
    }
  }, [open, userId]);

  const fetchRecentTransactions = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/transactions/user/${userId}?limit=5`);
      const result = await response.json();
      
      if (result.success) {
        setRecentTransactions(result.transactions);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const handleAddMoney = async () => {
    if (!addMoneyAmount || parseFloat(addMoneyAmount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive"
      });
      return;
    }

    if (parseFloat(addMoneyAmount) > 50000) {
      toast({
        title: "Amount Limit Exceeded",
        description: "Maximum ₹50,000 can be added at once",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const response = await fetch('http://localhost:5000/api/wallet/add-money', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          amount: parseFloat(addMoneyAmount),
          paymentMethod: selectedPaymentMethod
        })
      });

      const result = await response.json();

      if (result.success) {
        onBalanceUpdate(userBalance, result.newWalletBalance);
        setAddMoneyAmount('');
        
        toast({
          title: "Money Added Successfully!",
          description: result.message,
          variant: "default"
        });

        fetchRecentTransactions();
      } else {
        throw new Error(result.error || 'Failed to add money');
      }
    } catch (error) {
      toast({
        title: "Transaction Failed",
        description: error.message || "Something went wrong",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTransactionTime = (date: string) => {
    const now = new Date();
    const txDate = new Date(date);
    const diffInHours = (now.getTime() - txDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return txDate.toLocaleDateString();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl mx-auto max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-blue-600" />
            Wallet Management
          </DialogTitle>
        </DialogHeader>

        <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-blue-100 text-sm">Total Wallet Balance</p>
                <div className="flex items-center gap-2">
                  <h2 className="text-3xl font-bold">
                    {showBalance ? `₹${walletBalance.toLocaleString()}` : '••••••'}
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowBalance(!showBalance)}
                    className="text-white hover:bg-white/20"
                  >
                    {showBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-blue-100 text-sm">Main Balance</p>
                <p className="text-xl font-semibold">₹{userBalance.toLocaleString()}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                <span>Active</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="h-4 w-4" />
                <span>Verified</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="add-money">Add Money</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
          </TabsList>

          <TabsContent value="add-money" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5 text-green-600" />
                  Add Money to Wallet
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Enter Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="0.00"
                      value={addMoneyAmount}
                      onChange={(e) => setAddMoneyAmount(e.target.value)}
                      className="text-2xl font-bold text-center"
                    />
                    <p className="text-xs text-gray-500 text-center">
                      Minimum: ₹10 | Maximum: ₹50,000 per transaction
                    </p>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {quickAmounts.map(amount => (
                      <Button
                        key={amount}
                        variant="outline"
                        size="sm"
                        onClick={() => setAddMoneyAmount(amount.toString())}
                        className="text-xs"
                      >
                        ₹{amount}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Select Payment Method</Label>
                  <div className="grid gap-3">
                    {paymentMethods.map(method => {
                      const IconComponent = method.icon;
                      return (
                        <Card
                          key={method.id}
                          className={`cursor-pointer transition-all ${
                            selectedPaymentMethod === method.id
                              ? 'border-blue-500 bg-blue-50'
                              : 'hover:bg-gray-50'
                          }`}
                          onClick={() => setSelectedPaymentMethod(method.id)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <IconComponent className="h-5 w-5 text-gray-600" />
                                <span className="font-medium">{method.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-green-600">
                                  FREE
                                </Badge>
                                <div className={`w-4 h-4 rounded-full border-2 ${
                                  selectedPaymentMethod === method.id
                                    ? 'border-blue-500 bg-blue-500'
                                    : 'border-gray-300'
                                }`} />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                <Button
                  onClick={handleAddMoney}
                  disabled={isProcessing || !addMoneyAmount}
                  className="w-full h-12 text-lg"
                >
                  {isProcessing ? (
                    <>
                      <Clock className="h-5 w-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 mr-2" />
                      Add ₹{addMoneyAmount || '0'} to Wallet
                    </>
                  )}
                </Button>

                <Card className="bg-yellow-50 border-yellow-200">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-yellow-600 text-sm font-bold">!</span>
                      </div>
                      <div className="text-sm text-yellow-800">
                        <p className="font-medium mb-1">Important:</p>
                        <p>Money added to wallet will be credited to sahilvarde17-1@oksbi UPI account. This ensures secure and instant transfers.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transactions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                  Recent Transactions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {recentTransactions.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wallet className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
                    <p className="text-gray-500">Your wallet transactions will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentTransactions.map((transaction: any) => (
                      <div
                        key={transaction.transactionId}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {transaction.type === 'credit' ? (
                              <ArrowDownLeft className="h-5 w-5 text-green-600" />
                            ) : (
                              <ArrowUpRight className="h-5 w-5 text-red-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{transaction.description}</div>
                            <div className="text-xs text-gray-500">
                              {formatTransactionTime(transaction.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-bold ${
                            transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {transaction.type === 'credit' ? '+' : '-'}₹{transaction.amount.toLocaleString()}
                          </div>
                          <Badge
                            variant={transaction.status === 'completed' ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {transaction.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default WalletManager;