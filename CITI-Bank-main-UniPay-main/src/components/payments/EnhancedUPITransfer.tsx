import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { 
  Send, 
  User, 
  Smartphone, 
  CreditCard, 
  Clock, 
  CheckCircle,
  AlertCircle,
  QrCode,
  Contact,
  History
} from 'lucide-react';

interface UPITransferProps {
  open: boolean;
  onClose: () => void;
  userBalance: number;
  userId: string;
  onTransactionComplete: (transaction: any) => void;
}

const EnhancedUPITransfer: React.FC<UPITransferProps> = ({
  open,
  onClose,
  userBalance,
  userId,
  onTransactionComplete
}) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    recipientUpiId: '',
    amount: '',
    description: '',
    pin: ''
  });
  const [recentContacts, setRecentContacts] = useState([
    { upiId: 'john.doe@paytm', name: 'John Doe', lastUsed: '2 days ago' },
    { upiId: 'alice.smith@gpay', name: 'Alice Smith', lastUsed: '1 week ago' },
    { upiId: 'bob.wilson@phonepe', name: 'Bob Wilson', lastUsed: '2 weeks ago' }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactionResult, setTransactionResult] = useState(null);

  const validateUpiId = (upiId: string) => {
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
    return upiRegex.test(upiId);
  };

  const validateAmount = (amount: string) => {
    const num = parseFloat(amount);
    return num > 0 && num <= userBalance && num <= 100000; // Max ₹1,00,000 per transaction
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleContactSelect = (contact: any) => {
    setFormData(prev => ({ ...prev, recipientUpiId: contact.upiId }));
  };

  const proceedToAmount = () => {
    if (!validateUpiId(formData.recipientUpiId)) {
      toast({
        title: "Invalid UPI ID",
        description: "Please enter a valid UPI ID",
        variant: "destructive"
      });
      return;
    }
    setStep(2);
  };

  const proceedToConfirmation = () => {
    if (!validateAmount(formData.amount)) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount between ₹1 and ₹1,00,000",
        variant: "destructive"
      });
      return;
    }
    setStep(3);
  };

  const processTransfer = async () => {
    setIsProcessing(true);
    
    try {
      const response = await fetch('http://localhost:5000/api/upi/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fromUserId: userId,
          toUpiId: formData.recipientUpiId,
          amount: parseFloat(formData.amount),
          description: formData.description || `Payment to ${formData.recipientUpiId}`,
          pin: formData.pin
        })
      });

      const result = await response.json();

      if (result.success) {
        setTransactionResult(result);
        setStep(4);
        onTransactionComplete(result.transaction);
        
        toast({
          title: "Transfer Successful!",
          description: result.message,
          variant: "default"
        });
      } else if (result.isHighRisk) {
        // Handle high-risk transaction
        toast({
          title: "🚨 High-Risk Transaction Detected",
          description: result.message,
          variant: "destructive"
        });
        
        // Show high-risk alert
        alert(`🚨 SECURITY ALERT\n\n${result.message}\n\nRisk Score: ${result.riskScore}\nAction: ${result.recommendedAction}\n\nFor assistance, call: ${result.supportContact}`);
        
      } else {
        throw new Error(result.error || 'Transfer failed');
      }
    } catch (error) {
      toast({
        title: "Transfer Failed",
        description: error.message || "Something went wrong",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setFormData({
      recipientUpiId: '',
      amount: '',
      description: '',
      pin: ''
    });
    setTransactionResult(null);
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
            <Send className="h-5 w-5 text-blue-600" />
            Send Money via UPI
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Recipient Selection */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="upiId">Enter UPI ID or Mobile Number</Label>
              <div className="relative">
                <Input
                  id="upiId"
                  placeholder="example@upi or 9876543210"
                  value={formData.recipientUpiId}
                  onChange={(e) => handleInputChange('recipientUpiId', e.target.value)}
                  className="pr-10"
                />
                <QrCode className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Contact className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium">Recent Contacts</span>
              </div>
              
              {recentContacts.map((contact, index) => (
                <Card 
                  key={index} 
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleContactSelect(contact)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-sm">{contact.name}</div>
                          <div className="text-xs text-gray-500">{contact.upiId}</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {contact.lastUsed}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button 
              onClick={proceedToAmount} 
              className="w-full"
              disabled={!formData.recipientUpiId}
            >
              Continue
            </Button>
          </div>
        )}

        {/* Step 2: Amount Entry */}
        {step === 2 && (
          <div className="space-y-6">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium">Sending to</div>
                    <div className="text-sm text-blue-600">{formData.recipientUpiId}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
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
                  placeholder="What's this for?"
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

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                Back
              </Button>
              <Button onClick={proceedToConfirmation} className="flex-1">
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {step === 3 && (
          <div className="space-y-6">
            <Card className="border-2 border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-center">Confirm Transfer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    ₹{parseFloat(formData.amount).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {formData.description || 'Payment'}
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">To</span>
                    <span className="font-medium">{formData.recipientUpiId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">From</span>
                    <span className="font-medium">Your UPI Account</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction Fee</span>
                    <span className="font-medium text-green-600">FREE</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-2">
              <Label htmlFor="pin">Enter UPI PIN</Label>
              <Input
                id="pin"
                type="password"
                placeholder="••••••"
                maxLength={6}
                value={formData.pin}
                onChange={(e) => handleInputChange('pin', e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={processTransfer} 
                className="flex-1"
                disabled={isProcessing || formData.pin.length < 4}
              >
                {isProcessing ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Send Money'
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 4 && transactionResult && (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-green-600 mb-2">
                Transfer Successful!
              </h3>
              <p className="text-gray-600">
                ₹{parseFloat(formData.amount).toLocaleString()} sent successfully
              </p>
            </div>

            <Card className="bg-gray-50">
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Transaction ID</span>
                  <span className="font-mono">{transactionResult.transaction.transactionId}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>To</span>
                  <span>{formData.recipientUpiId}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Time</span>
                  <span>{new Date().toLocaleTimeString()}</span>
                </div>
              </CardContent>
            </Card>

            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedUPITransfer;