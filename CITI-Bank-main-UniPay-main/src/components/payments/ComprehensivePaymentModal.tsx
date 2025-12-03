import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  CreditCard, Smartphone, Calendar, Target, ShoppingBag, 
  CheckCircle, XCircle, Loader2, QrCode, Clock, Repeat 
} from 'lucide-react';
import QRCode from 'react-qr-code';
import { BackendRazorpayService } from '@/services/backendRazorpayService';
import { auth } from '@/firebase/firebaseConfig';

interface ComprehensivePaymentModalProps {
  open: boolean;
  onClose: () => void;
  onTransaction?: (transaction: any) => void;
}

const ComprehensivePaymentModal: React.FC<ComprehensivePaymentModalProps> = ({ 
  open, 
  onClose, 
  onTransaction 
}) => {
  const [amount, setAmount] = useState('');
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [customMerchant, setCustomMerchant] = useState('');
  const [note, setNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [transactionData, setTransactionData] = useState<any>(null);
  const [merchants, setMerchants] = useState<any>({});
  const [qrData, setQrData] = useState('');
  
  // Savings & Schedule
  const [savingsGoal, setSavingsGoal] = useState('');
  const [scheduleFrequency, setScheduleFrequency] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  
  const { toast } = useToast();
  const razorpayService = BackendRazorpayService.getInstance();
  const currentUser = auth.currentUser;

  useEffect(() => {
    if (open) {
      loadMerchants();
    }
  }, [open]);

  const loadMerchants = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/merchants');
      const data = await response.json();
      if (data.success) {
        setMerchants(data.merchants);
      }
    } catch (error) {
      console.error('Error loading merchants:', error);
    }
  };

  const handleRazorpayPayment = async () => {
    if (!amount || (!selectedMerchant && !customMerchant)) {
      toast({
        title: "Missing Information",
        description: "Please fill amount and select/enter merchant",
        variant: "destructive"
      });
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');

    try {
      const merchantInfo = selectedMerchant 
        ? merchants[selectedMerchant] 
        : { name: customMerchant, category: 'Others', icon: '💳' };

      const order = await razorpayService.createOrder(
        amountNum, 
        `Payment to ${merchantInfo.name}`,
        currentUser?.uid,
        merchantInfo
      );
      
      const userDetails = {
        name: currentUser?.displayName || 'User',
        email: currentUser?.email || 'user@example.com',
        contact: '9999999999'
      };

      const transaction = await razorpayService.initiatePayment(
        order, 
        userDetails, 
        `Payment to ${merchantInfo.name}`
      );

      setPaymentStatus('success');
      setTransactionData(transaction);
      
      toast({
        title: "Payment Successful! 🎉",
        description: `₹${amountNum} paid to ${merchantInfo.name}`,
      });
      
      if (onTransaction) {
        onTransaction({
          id: transaction.id,
          amount: -amountNum,
          description: `Payment to ${merchantInfo.name}`,
          merchant: merchantInfo.name,
          date: transaction.timestamp,
          status: 'Completed',
          type: 'Razorpay',
          category: merchantInfo.category,
          transactionRef: transaction.payment_id
        });
      }

      // Handle savings goal
      if (savingsGoal) {
        await handleSavingsGoal(amountNum);
      }

      // Handle scheduled payment
      if (scheduleFrequency && scheduleDate) {
        await handleSchedulePayment(merchantInfo, amountNum);
      }
      
    } catch (error) {
      console.error('Payment error:', error);
      setIsProcessing(false);
      setPaymentStatus('failed');
      toast({
        title: "Payment Failed",
        description: error instanceof Error ? error.message : "Could not process payment",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSavingsGoal = async (transactionAmount: number) => {
    try {
      const savingsAmount = (transactionAmount * parseFloat(savingsGoal)) / 100;
      
      await fetch(`http://localhost:5000/api/savings/${currentUser?.uid}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalName: 'Auto-Save from Payments',
          targetAmount: 10000,
          currentAmount: savingsAmount,
          deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        })
      });

      toast({
        title: "Savings Updated! 💰",
        description: `₹${savingsAmount.toFixed(2)} saved automatically`,
      });
    } catch (error) {
      console.error('Savings error:', error);
    }
  };

  const handleSchedulePayment = async (merchantInfo: any, amount: number) => {
    try {
      await fetch(`http://localhost:5000/api/schedule/${currentUser?.uid}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantInfo,
          amount,
          frequency: scheduleFrequency,
          nextDate: scheduleDate
        })
      });

      toast({
        title: "Payment Scheduled! ⏰",
        description: `Recurring payment set for ${merchantInfo.name}`,
      });
    } catch (error) {
      console.error('Schedule error:', error);
    }
  };

  const generateUPIQR = () => {
    if (!amount || !selectedMerchant) {
      toast({
        title: "Missing Information",
        description: "Please select amount and merchant",
        variant: "destructive"
      });
      return;
    }

    const merchantInfo = merchants[selectedMerchant];
    const upiString = `upi://pay?pa=merchant@upi&pn=${merchantInfo.name}&am=${amount}&cu=INR&tn=Payment to ${merchantInfo.name}`;
    setQrData(upiString);
  };

  const resetForm = () => {
    setAmount('');
    setSelectedMerchant('');
    setCustomMerchant('');
    setNote('');
    setQrData('');
    setPaymentStatus('idle');
    setTransactionData(null);
    setIsProcessing(false);
    setSavingsGoal('');
    setScheduleFrequency('');
    setScheduleDate('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const quickAmounts = [100, 500, 1000, 2000, 5000];
  const savingsOptions = ['5', '10', '15', '20'];

  if (paymentStatus === 'success') {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-green-600">Payment Successful!</h3>
            <p className="text-muted-foreground">
              ₹{amount} paid to {selectedMerchant ? merchants[selectedMerchant]?.name : customMerchant}
            </p>
            <div className="text-sm text-muted-foreground space-y-1">
              <div>Transaction ID: {transactionData?.id}</div>
              <div>Payment ID: {transactionData?.payment_id}</div>
            </div>
            <Button onClick={handleClose} className="mt-4">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (paymentStatus === 'failed') {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-xl font-semibold text-red-600">Payment Failed</h3>
            <p className="text-muted-foreground">Transaction could not be completed</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPaymentStatus('idle')}>
                Try Again
              </Button>
              <Button onClick={handleClose}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <CreditCard className="w-5 h-5 text-blue-600" />
            UniPay - Complete Payment Solution
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="payment" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="payment">Quick Pay</TabsTrigger>
            <TabsTrigger value="upi-qr">UPI QR</TabsTrigger>
            <TabsTrigger value="savings">Smart Save</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
          </TabsList>

          <TabsContent value="payment" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="text-lg font-medium"
                  />
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {quickAmounts.map((amt) => (
                      <Button
                        key={amt}
                        variant="outline"
                        size="sm"
                        onClick={() => setAmount(amt.toString())}
                        className="text-xs"
                      >
                        ₹{amt}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="merchant">Select Merchant</Label>
                  <Select value={selectedMerchant} onValueChange={setSelectedMerchant}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose merchant" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(merchants).map(([key, merchant]: [string, any]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <span>{merchant.icon}</span>
                            <span>{merchant.name}</span>
                            <span className="text-xs text-muted-foreground">({merchant.category})</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {!selectedMerchant && (
                  <div>
                    <Label htmlFor="customMerchant">Or Enter Custom Merchant</Label>
                    <Input
                      id="customMerchant"
                      placeholder="Enter merchant name"
                      value={customMerchant}
                      onChange={(e) => setCustomMerchant(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="note">Note (Optional)</Label>
                  <Input
                    id="note"
                    placeholder="Payment note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <Card className="p-4 bg-gradient-to-r from-blue-50 to-purple-50">
                  <div className="text-center space-y-2">
                    <CreditCard className="w-8 h-8 mx-auto text-blue-600" />
                    <h3 className="font-semibold">Razorpay Gateway</h3>
                    <p className="text-sm text-muted-foreground">
                      Cards • Net Banking • UPI • Wallets • Pay Later
                    </p>
                    <div className="text-xs text-green-600 font-medium">
                      ✅ All Payment Methods Available
                    </div>
                  </div>
                </Card>

                <Button
                  onClick={handleRazorpayPayment}
                  disabled={isProcessing || !amount || (!selectedMerchant && !customMerchant)}
                  className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Payment...
                    </div>
                  ) : (
                    `Pay ₹${amount || '0'}`
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="upi-qr" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label>Amount (₹)</Label>
                  <Input
                    type="number"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Select Merchant</Label>
                  <Select value={selectedMerchant} onValueChange={setSelectedMerchant}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose merchant" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(merchants).map(([key, merchant]: [string, any]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <span>{merchant.icon}</span>
                            <span>{merchant.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={generateUPIQR} className="w-full">
                  <QrCode className="w-4 h-4 mr-2" />
                  Generate UPI QR Code
                </Button>
              </div>

              <div className="flex flex-col items-center justify-center">
                {qrData ? (
                  <div className="space-y-4 text-center">
                    <div className="bg-white p-4 rounded-lg shadow-lg">
                      <QRCode value={qrData} size={200} />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <p>Scan with any UPI app to pay</p>
                      <p className="font-semibold">
                        ₹{amount} to {selectedMerchant ? merchants[selectedMerchant]?.name : 'Merchant'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <QrCode className="w-16 h-16 mx-auto text-muted-foreground" />
                    <p className="text-muted-foreground">
                      Select amount and merchant to generate QR code
                    </p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="savings" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-800">Smart Savings</h3>
                  </div>
                  <p className="text-sm text-green-700">
                    Automatically save a percentage of every payment you make
                  </p>
                </div>

                <div>
                  <Label>Savings Percentage</Label>
                  <Select value={savingsGoal} onValueChange={setSavingsGoal}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose savings %" />
                    </SelectTrigger>
                    <SelectContent>
                      {savingsOptions.map((percent) => (
                        <SelectItem key={percent} value={percent}>
                          {percent}% of each payment
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {savingsGoal && amount && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-blue-800">
                      You'll save ₹{((parseFloat(amount) * parseFloat(savingsGoal)) / 100).toFixed(2)} from this payment
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <Card className="p-4 bg-gradient-to-r from-green-50 to-blue-50">
                  <div className="text-center space-y-2">
                    <Target className="w-8 h-8 mx-auto text-green-600" />
                    <h3 className="font-semibold">Auto-Save Feature</h3>
                    <p className="text-sm text-muted-foreground">
                      Build wealth automatically with every payment
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="schedule" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5 text-purple-600" />
                    <h3 className="font-semibold text-purple-800">Schedule Payments</h3>
                  </div>
                  <p className="text-sm text-purple-700">
                    Set up recurring payments for bills and subscriptions
                  </p>
                </div>

                <div>
                  <Label>Frequency</Label>
                  <Select value={scheduleFrequency} onValueChange={setScheduleFrequency}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Next Payment Date</Label>
                  <Input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <Card className="p-4 bg-gradient-to-r from-purple-50 to-pink-50">
                  <div className="text-center space-y-2">
                    <Repeat className="w-8 h-8 mx-auto text-purple-600" />
                    <h3 className="font-semibold">Recurring Payments</h3>
                    <p className="text-sm text-muted-foreground">
                      Never miss a payment again
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ComprehensivePaymentModal;