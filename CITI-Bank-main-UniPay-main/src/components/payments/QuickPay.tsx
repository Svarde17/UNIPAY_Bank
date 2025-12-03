import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { Zap, Smartphone, CheckCircle, ExternalLink } from 'lucide-react';

interface QuickPayProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userBalance: number;
  onTransactionComplete: (transaction: any) => void;
}

const QuickPay: React.FC<QuickPayProps> = ({
  open,
  onClose,
  userId,
  userBalance,
  onTransactionComplete
}) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    merchantMobile: '',
    amount: '',
    description: ''
  });
  const [transaction, setTransaction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.merchantMobile || formData.merchantMobile.length !== 10) {
      toast({
        title: "Invalid Mobile Number",
        description: "Please enter a valid 10-digit mobile number",
        variant: "destructive"
      });
      return false;
    }

    const amount = parseFloat(formData.amount);
    if (!amount || amount <= 0 || amount > userBalance) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount within your balance",
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  const initiatePayment = async () => {
    if (!validateForm()) return;

    setIsProcessing(true);
    try {
      const response = await fetch('http://localhost:5000/api/quick-pay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          merchantMobile: formData.merchantMobile,
          amount: parseFloat(formData.amount),
          description: formData.description || `Payment to ${formData.merchantMobile}`
        })
      });

      const result = await response.json();

      if (result.success) {
        setTransaction(result.transaction);
        setStep(2);
        
        // Open UPI app
        window.open(result.upiUrl, '_blank');
        
        toast({
          title: "UPI App Opened",
          description: "Complete the payment in your UPI app",
          variant: "default"
        });
      } else if (result.isHighRisk) {
        // Handle high-risk payment
        toast({
          title: "🚨 High-Risk Payment Detected",
          description: result.message,
          variant: "destructive"
        });
        
        // Show high-risk alert
        alert(`🚨 SECURITY ALERT\n\n${result.message}\n\nRisk Score: ${result.riskScore}\nAction: ${result.recommendedAction}\n\nFor assistance, call: ${result.supportContact}`);
        
      } else {
        throw new Error(result.error || 'Payment initiation failed');
      }
    } catch (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmPayment = async (status: 'success' | 'failed') => {
    if (!transaction) return;

    try {
      const upiTransactionId = status === 'success' ? `UPI${Date.now()}` : null;
      
      const response = await fetch('http://localhost:5000/api/quick-pay/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transactionId: transaction.transactionId,
          upiTransactionId,
          status
        })
      });

      const result = await response.json();

      if (result.success) {
        if (status === 'success') {
          onTransactionComplete({
            ...transaction,
            status: 'completed',
            upiTransactionId
          });
          
          toast({
            title: "Payment Successful!",
            description: `₹${formData.amount} paid to ${formData.merchantMobile}`,
            variant: "default"
          });
        } else {
          toast({
            title: "Payment Failed",
            description: "Transaction was not completed",
            variant: "destructive"
          });
        }
        
        setStep(3);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update transaction status",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    setStep(1);
    setFormData({
      merchantMobile: '',
      amount: '',
      description: ''
    });
    setTransaction(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-orange-600" />
            Quick Pay
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Enter Details */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="merchantMobile">Merchant Mobile Number</Label>
                <Input
                  id="merchantMobile"
                  placeholder="9876543210"
                  value={formData.merchantMobile}
                  onChange={(e) => handleInputChange('merchantMobile', e.target.value)}
                  maxLength={10}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                  className="text-2xl font-bold text-center"
                />
                <div className="text-xs text-gray-500 text-center">
                  Available Balance: ₹{userBalance.toLocaleString()}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Input
                  id="description"
                  placeholder="What's this payment for?"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                />
              </div>

              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-3 gap-2">
                {[100, 500, 1000].map(amount => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="sm"
                    onClick={() => handleInputChange('amount', amount.toString())}
                  >
                    ₹{amount}
                  </Button>
                ))}
              </div>
            </div>

            <Button 
              onClick={initiatePayment} 
              className="w-full"
              disabled={isProcessing || !formData.merchantMobile || !formData.amount}
            >
              {isProcessing ? (
                <>
                  <Smartphone className="h-4 w-4 mr-2 animate-pulse" />
                  Opening UPI App...
                </>
              ) : (
                <>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Pay ₹{formData.amount || '0'}
                </>
              )}
            </Button>
          </div>
        )}

        {/* Step 2: Payment Confirmation */}
        {step === 2 && (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                <Smartphone className="h-8 w-8 text-orange-600" />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold mb-2">Complete Payment in UPI App</h3>
              <p className="text-gray-600 mb-4">
                We've opened your UPI app with pre-filled details:
              </p>
              
              <Card className="bg-gray-50">
                <CardContent className="p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>To:</span>
                    <span className="font-medium">{formData.merchantMobile}@paytm</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Amount:</span>
                    <span className="font-bold text-lg">₹{formData.amount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Description:</span>
                    <span>{formData.description || 'Payment'}</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Did you complete the payment successfully?
              </p>
              
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => confirmPayment('failed')}
                  className="flex-1"
                >
                  Payment Failed
                </Button>
                <Button 
                  onClick={() => confirmPayment('success')}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  Payment Successful
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 3 && (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-green-600 mb-2">
                Payment Processed!
              </h3>
              <p className="text-gray-600">
                ₹{formData.amount} payment to {formData.merchantMobile}
              </p>
            </div>

            {transaction && (
              <Card className="bg-gray-50">
                <CardContent className="p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Transaction ID</span>
                    <span className="font-mono text-xs">{transaction.transactionId}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Time</span>
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default QuickPay;