import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Smartphone, CreditCard, Wallet, ShoppingBag, Building2, 
  QrCode, Shield, Zap, CheckCircle, AlertCircle, Clock
} from 'lucide-react';
import { auth, db } from '@/firebase/firebaseConfig';
import { collection, addDoc, serverTimestamp, doc, updateDoc, getDoc } from 'firebase/firestore';
import { useBankAccount } from '@/hooks/useBankAccount';

interface EnhancedPaymentModalProps {
  open: boolean;
  onClose: () => void;
  onTransaction?: (transaction: any) => void;
}

const EnhancedPaymentModal: React.FC<EnhancedPaymentModalProps> = ({ open, onClose, onTransaction }) => {
  const { account } = useBankAccount();
  const [activeTab, setActiveTab] = useState('upi');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [upiId, setUpiId] = useState('');
  const [selectedBank, setSelectedBank] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const { toast } = useToast();

  const upiApps = [
    { id: 'gpay', name: 'Google Pay', icon: '🟢', color: 'bg-green-100 text-green-800' },
    { id: 'phonepe', name: 'PhonePe', icon: '🟣', color: 'bg-purple-100 text-purple-800' },
    { id: 'paytm', name: 'Paytm', icon: '🔵', color: 'bg-blue-100 text-blue-800' },
    { id: 'bhim', name: 'BHIM UPI', icon: '🟠', color: 'bg-orange-100 text-orange-800' }
  ];

  const banks = [
    'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 
    'Kotak Mahindra Bank', 'Punjab National Bank', 'Bank of Baroda'
  ];

  const eWallets = [
    { id: 'paytm', name: 'Paytm Wallet', icon: '💙', balance: '₹2,450' },
    { id: 'mobikwik', name: 'MobiKwik', icon: '💚', balance: '₹1,200' },
    { id: 'freecharge', name: 'FreeCharge', icon: '💛', balance: '₹850' },
    { id: 'amazonpay', name: 'Amazon Pay', icon: '🧡', balance: '₹3,100' }
  ];

  const eCommercePartners = [
    { id: 'amazon', name: 'Amazon', icon: '🛒', offer: '5% Cashback' },
    { id: 'flipkart', name: 'Flipkart', icon: '🛍️', offer: '10% Off' },
    { id: 'myntra', name: 'Myntra', icon: '👕', offer: '15% Off' },
    { id: 'zomato', name: 'Zomato', icon: '🍕', offer: 'Free Delivery' }
  ];

  const handlePayment = async () => {
    if (!amount || !recipient) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    if (!account) {
      toast({
        title: "No Account Found",
        description: "Please create a bank account first",
        variant: "destructive"
      });
      return;
    }

    const paymentAmount = Number(amount);
    if (account.balance < paymentAmount) {
      toast({
        title: "Insufficient Balance",
        description: `Your balance is ₹${account.balance}. Please add money to your account.`,
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');

    setTimeout(async () => {
      const isSuccess = Math.random() > 0.1;
      
      if (isSuccess && auth.currentUser) {
        try {
          // Deduct money from account
          await updateDoc(doc(db, 'bankAccounts', auth.currentUser.uid), {
            balance: account.balance - paymentAmount
          });

          // Add transaction record
          const transaction = {
            amount: -Math.abs(paymentAmount),
            recipient,
            merchant: recipient,
            method: activeTab,
            description: `Payment via ${activeTab.toUpperCase()}`,
            status: 'Completed',
            type: 'Payment',
            category: 'Digital Payment',
            date: new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString(),
            reference: `TXN${Date.now()}`,
            location: 'Online',
            userId: auth.currentUser.uid,
            timestamp: serverTimestamp()
          };

          await addDoc(collection(db, 'payments'), transaction);
          
          if (onTransaction) {
            onTransaction(transaction);
          }

          setPaymentStatus('success');
          toast({
            title: "Payment Successful!",
            description: `₹${amount} sent to ${recipient}`,
          });

          setTimeout(() => {
            onClose();
            resetForm();
          }, 2000);
        } catch (error) {
          console.error('Error processing payment:', error);
          setPaymentStatus('failed');
          toast({
            title: "Payment Failed",
            description: "Transaction failed. Please try again.",
            variant: "destructive"
          });
        }
      } else {
        setPaymentStatus('failed');
        toast({
          title: "Payment Failed",
          description: "Please try again or use a different payment method",
          variant: "destructive"
        });
      }
      
      setIsProcessing(false);
    }, 3000);
  };

  const resetForm = () => {
    setAmount('');
    setRecipient('');
    setUpiId('');
    setSelectedBank('');
    setCardNumber('');
    setExpiryDate('');
    setCvv('');
    setPaymentStatus('idle');
    setIsProcessing(false);
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Enhanced Payment Gateway
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="amount">Amount (₹)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isProcessing}
              />
            </div>
            <div>
              <Label htmlFor="recipient">Recipient</Label>
              <Input
                id="recipient"
                placeholder="Name or UPI ID"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                disabled={isProcessing}
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="upi" className="flex items-center gap-1">
                <Smartphone className="h-4 w-4" />
                UPI
              </TabsTrigger>
              <TabsTrigger value="cards" className="flex items-center gap-1">
                <CreditCard className="h-4 w-4" />
                Cards
              </TabsTrigger>
              <TabsTrigger value="wallets" className="flex items-center gap-1">
                <Wallet className="h-4 w-4" />
                Wallets
              </TabsTrigger>
              <TabsTrigger value="ecommerce" className="flex items-center gap-1">
                <ShoppingBag className="h-4 w-4" />
                Shopping
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upi" className="space-y-4">
              <div>
                <Label htmlFor="upiId">UPI ID (Optional)</Label>
                <Input
                  id="upiId"
                  placeholder="yourname@upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {upiApps.map((app) => (
                  <Card key={app.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl mb-2">{app.icon}</div>
                      <div className="font-medium">{app.name}</div>
                      <Badge className={`mt-2 ${app.color}`}>
                        Instant
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="cards" className="space-y-4">
              <div>
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input
                  id="cardNumber"
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  disabled={isProcessing}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="expiryDate">Expiry Date</Label>
                  <Input
                    id="expiryDate"
                    placeholder="MM/YY"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
                <div>
                  <Label htmlFor="cvv">CVV</Label>
                  <Input
                    id="cvv"
                    placeholder="123"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="bank">Select Bank</Label>
                <Select value={selectedBank} onValueChange={setSelectedBank}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose your bank" />
                  </SelectTrigger>
                  <SelectContent>
                    {banks.map((bank) => (
                      <SelectItem key={bank} value={bank}>{bank}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="wallets" className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {eWallets.map((wallet) => (
                  <Card key={wallet.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{wallet.icon}</div>
                        <div>
                          <div className="font-medium">{wallet.name}</div>
                          <div className="text-sm text-gray-500">Balance: {wallet.balance}</div>
                        </div>
                      </div>
                      <Badge variant="outline">Available</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="ecommerce" className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {eCommercePartners.map((partner) => (
                  <Card key={partner.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl mb-2">{partner.icon}</div>
                      <div className="font-medium">{partner.name}</div>
                      <Badge className="mt-2 bg-green-100 text-green-800">
                        {partner.offer}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-center gap-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            <Shield className="h-4 w-4 text-green-600" />
            <span>Balance: ₹{account?.balance?.toLocaleString() || '0'} • 256-bit SSL encryption</span>
          </div>

          <AnimatePresence>
            {paymentStatus !== 'idle' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center py-6"
              >
                {paymentStatus === 'processing' && (
                  <div className="space-y-3">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
                    <div className="text-lg font-medium">Processing Payment...</div>
                    <div className="text-sm text-gray-600">Please wait while we process your transaction</div>
                  </div>
                )}
                
                {paymentStatus === 'success' && (
                  <div className="space-y-3">
                    <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
                    <div className="text-lg font-medium text-green-600">Payment Successful!</div>
                    <div className="text-sm text-gray-600">₹{amount} sent to {recipient}</div>
                  </div>
                )}
                
                {paymentStatus === 'failed' && (
                  <div className="space-y-3">
                    <AlertCircle className="h-12 w-12 text-red-600 mx-auto" />
                    <div className="text-lg font-medium text-red-600">Payment Failed</div>
                    <div className="text-sm text-gray-600">Please try again or contact support</div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {paymentStatus === 'idle' && (
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={handlePayment} 
                disabled={isProcessing || !amount || !recipient}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600"
              >
                {isProcessing ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  `Pay ₹${amount || '0'}`
                )}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedPaymentModal;