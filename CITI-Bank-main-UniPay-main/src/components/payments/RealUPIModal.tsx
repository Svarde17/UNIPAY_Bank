import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { QrCode, Smartphone, CreditCard, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import QRCode from 'react-qr-code';
import { RazorpayService } from '@/services/razorpayService';
import { auth } from '@/firebase/firebaseConfig';

interface RealUPIModalProps {
  open: boolean;
  onClose: () => void;
  onTransaction?: (transaction: any) => void;
}

const RealUPIModal: React.FC<RealUPIModalProps> = ({ open, onClose, onTransaction }) => {
  const [amount, setAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [note, setNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrData, setQrData] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [transactionId, setTransactionId] = useState('');
  
  const { toast } = useToast();
  const razorpayService = RazorpayService.getInstance();
  const currentUser = auth.currentUser;

  useEffect(() => {
    const handleTransactionUpdate = (transaction: any) => {
      if (transaction.status === 'paid') {
        setPaymentStatus('success');
        setTransactionId(transaction.paymentId || transaction.id);
        toast({
          title: "Payment Successful! 🎉",
          description: `₹${transaction.amount} paid successfully`,
        });
        
        if (onTransaction) {
          onTransaction({
            id: transaction.id,
            amount: -transaction.amount,
            description: `UPI Payment - ${merchantName || 'Payment'}`,
            merchant: merchantName || 'UPI Payment',
            date: new Date().toISOString(),
            status: 'Completed',
            type: 'UPI',
            transactionRef: transaction.paymentId || transaction.id
          });
        }
      } else if (transaction.status === 'failed') {
        setPaymentStatus('failed');
        toast({
          title: "Payment Failed",
          description: "Transaction could not be completed",
          variant: "destructive"
        });
      }
    };

    razorpayService.addTransactionListener(handleTransactionUpdate);
    return () => razorpayService.removeTransactionListener(handleTransactionUpdate);
  }, [merchantName, onTransaction, toast]);

  const generateQRCode = () => {
    if (!amount || !upiId || !merchantName) {
      toast({
        title: "Missing Information",
        description: "Please fill amount, UPI ID, and merchant name",
        variant: "destructive"
      });
      return;
    }

    const qrString = razorpayService.generateUPIQRData(
      parseFloat(amount),
      merchantName,
      upiId,
      note
    );
    setQrData(qrString);
  };

  const handleRazorpayPayment = async () => {
    if (!amount || !merchantName) {
      toast({
        title: "Missing Information",
        description: "Please fill amount and merchant name",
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
      console.log('Creating order for amount:', amountNum);
      const order = await razorpayService.createOrder(amountNum, `Payment to ${merchantName}`);
      console.log('Order created:', order);
      
      const userDetails = {
        name: currentUser?.displayName || 'User',
        email: currentUser?.email || 'user@example.com',
        contact: '9999999999'
      };

      console.log('Initiating payment with details:', userDetails);
      await razorpayService.initiatePayment(order, userDetails, `Payment to ${merchantName}`);
      
    } catch (error) {
      console.error('Payment error:', error);
      setIsProcessing(false);
      setPaymentStatus('failed');
      toast({
        title: "Payment Failed",
        description: error instanceof Error ? error.message : "Could not initiate payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setAmount('');
    setUpiId('');
    setMerchantName('');
    setNote('');
    setQrData('');
    setPaymentStatus('idle');
    setTransactionId('');
    setIsProcessing(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const quickAmounts = [100, 500, 1000, 2000, 5000];

  if (paymentStatus === 'success') {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-green-600">Payment Successful!</h3>
            <p className="text-muted-foreground">₹{amount} paid to {merchantName}</p>
            <div className="text-sm text-muted-foreground">
              Transaction ID: {transactionId}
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
              <Button onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Smartphone className="w-5 h-5 text-blue-600" />
            UPI Payment
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="payment" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="payment">Make Payment</TabsTrigger>
            <TabsTrigger value="qr">QR Code</TabsTrigger>
          </TabsList>

          <TabsContent value="payment" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <Label htmlFor="merchantName">Merchant/Payee Name</Label>
                  <Input
                    id="merchantName"
                    placeholder="Enter merchant name"
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                  />
                </div>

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
                    <h3 className="font-semibold">Secure Payment</h3>
                    <p className="text-sm text-muted-foreground">
                      Powered by Razorpay - India's most trusted payment gateway
                    </p>
                  </div>
                </Card>

                <Button
                  onClick={handleRazorpayPayment}
                  disabled={isProcessing || !amount || !merchantName}
                  className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {isProcessing ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </div>
                  ) : (
                    `Pay ₹${amount || '0'}`
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="qr" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="qr-amount">Amount (₹)</Label>
                  <Input
                    id="qr-amount"
                    type="number"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="qr-upi">UPI ID</Label>
                  <Input
                    id="qr-upi"
                    placeholder="user@bank"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="qr-merchant">Merchant Name</Label>
                  <Input
                    id="qr-merchant"
                    placeholder="Enter merchant name"
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="qr-note">Note (Optional)</Label>
                  <Input
                    id="qr-note"
                    placeholder="Payment note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <Button onClick={generateQRCode} className="w-full">
                  <QrCode className="w-4 h-4 mr-2" />
                  Generate QR Code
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
                      <p className="font-semibold">₹{amount} to {merchantName}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <QrCode className="w-16 h-16 mx-auto text-muted-foreground" />
                    <p className="text-muted-foreground">
                      Fill the details and click "Generate QR Code" to create a payment QR
                    </p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default RealUPIModal;