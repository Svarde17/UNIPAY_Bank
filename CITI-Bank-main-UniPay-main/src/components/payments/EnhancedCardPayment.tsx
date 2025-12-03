import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';
import { 
  CreditCard, 
  Shield, 
  CheckCircle, 
  AlertTriangle,
  Lock,
  Smartphone,
  Fingerprint
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_51RStEvPCT3HRZ8Yz9P7Au7CY73VSEpBla3YShAB85r7R2ruIKQBq5UriNXsuX9ENQODv1sTjfVrith9BsjqIDurS00VbbE0Fft');

interface EnhancedCardPaymentProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  onTransactionComplete: (transaction: any) => void;
}

const CardPaymentForm: React.FC<{
  userId: string;
  onTransactionComplete: (transaction: any) => void;
  onClose: () => void;
}> = ({ userId, onTransactionComplete, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentData, setPaymentData] = useState({
    amount: '',
    description: '',
    merchantName: '',
    cardholderName: '',
    billingAddress: {
      line1: '',
      city: '',
      postal_code: '',
      country: 'IN'
    }
  });

  const handleInputChange = (field: string, value: string) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setPaymentData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent as keyof typeof prev],
          [child]: value
        }
      }));
    } else {
      setPaymentData(prev => ({ ...prev, [field]: value }));
    }
  };

  const validateStep1 = () => {
    const amount = parseFloat(paymentData.amount);
    if (!amount || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive"
      });
      return false;
    }
    if (!paymentData.merchantName.trim()) {
      toast({
        title: "Merchant Required",
        description: "Please enter merchant name",
        variant: "destructive"
      });
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!paymentData.cardholderName.trim()) {
      toast({
        title: "Cardholder Name Required",
        description: "Please enter cardholder name",
        variant: "destructive"
      });
      return false;
    }
    if (!paymentData.billingAddress.line1.trim()) {
      toast({
        title: "Billing Address Required",
        description: "Please enter billing address",
        variant: "destructive"
      });
      return false;
    }
    return true;
  };

  const processPayment = async () => {
    if (!stripe || !elements) return;

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    setIsProcessing(true);

    try {
      // Create payment intent
      const response = await fetch('http://localhost:5000/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: parseFloat(paymentData.amount),
          currency: 'inr',
          userId
        })
      });

      const { clientSecret } = await response.json();

      // Confirm payment
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: paymentData.cardholderName,
            address: paymentData.billingAddress
          }
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (paymentIntent.status === 'succeeded') {
        const transaction = {
          transactionId: `card_${Date.now()}`,
          userId,
          amount: parseFloat(paymentData.amount),
          description: paymentData.description || `Payment to ${paymentData.merchantName}`,
          merchantName: paymentData.merchantName,
          type: 'card_payment',
          paymentMethod: 'Credit/Debit Card',
          status: 'completed',
          stripePaymentId: paymentIntent.id,
          createdAt: new Date().toISOString()
        };

        onTransactionComplete(transaction);
        setStep(4);

        toast({
          title: "Payment Successful!",
          description: `₹${paymentData.amount} paid successfully`,
          variant: "default"
        });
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

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Payment Details */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CreditCard className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold mb-2">Card Payment</h3>
            <p className="text-gray-600">Secure payment with your credit or debit card</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="amount">Amount (₹)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0.00"
                value={paymentData.amount}
                onChange={(e) => handleInputChange('amount', e.target.value)}
                className="text-2xl font-bold text-center"
              />
            </div>

            <div>
              <Label htmlFor="merchantName">Merchant Name</Label>
              <Input
                id="merchantName"
                placeholder="Enter merchant name"
                value={paymentData.merchantName}
                onChange={(e) => handleInputChange('merchantName', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Input
                id="description"
                placeholder="What's this payment for?"
                value={paymentData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {[500, 1000, 2000].map(amount => (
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
            onClick={() => validateStep1() && setStep(2)} 
            className="w-full"
            disabled={!paymentData.amount || !paymentData.merchantName}
          >
            Continue to Card Details
          </Button>
        </div>
      )}

      {/* Step 2: Billing Information */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold mb-2">Billing Information</h3>
            <p className="text-gray-600">Enter your billing details</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="cardholderName">Cardholder Name</Label>
              <Input
                id="cardholderName"
                placeholder="Name on card"
                value={paymentData.cardholderName}
                onChange={(e) => handleInputChange('cardholderName', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="address">Billing Address</Label>
              <Input
                id="address"
                placeholder="Street address"
                value={paymentData.billingAddress.line1}
                onChange={(e) => handleInputChange('billingAddress.line1', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  placeholder="City"
                  value={paymentData.billingAddress.city}
                  onChange={(e) => handleInputChange('billingAddress.city', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="postal">Postal Code</Label>
                <Input
                  id="postal"
                  placeholder="PIN Code"
                  value={paymentData.billingAddress.postal_code}
                  onChange={(e) => handleInputChange('billingAddress.postal_code', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
              Back
            </Button>
            <Button 
              onClick={() => validateStep2() && setStep(3)} 
              className="flex-1"
              disabled={!paymentData.cardholderName || !paymentData.billingAddress.line1}
            >
              Continue to Payment
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Card Details & Payment */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-8 w-8 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold mb-2">Card Details</h3>
            <p className="text-gray-600">Enter your card information securely</p>
          </div>

          {/* Payment Summary */}
          <Card className="bg-gray-50">
            <CardContent className="p-4">
              <div className="flex justify-between items-center mb-2">
                <span>Amount:</span>
                <span className="font-bold text-lg">₹{paymentData.amount}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span>Merchant:</span>
                <span className="font-medium">{paymentData.merchantName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Description:</span>
                <span className="text-sm text-gray-600">{paymentData.description || 'Payment'}</span>
              </div>
            </CardContent>
          </Card>

          {/* Stripe Card Element */}
          <div className="space-y-4">
            <Label>Card Information</Label>
            <div className="p-4 border rounded-lg bg-white">
              <CardElement options={cardElementOptions} />
            </div>
          </div>

          {/* Security Features */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-blue-800">Secure Payment</span>
            </div>
            <div className="text-sm text-blue-700 space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                <span>256-bit SSL encryption</span>
              </div>
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4" />
                <span>PCI DSS compliant</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
              Back
            </Button>
            <Button 
              onClick={processPayment} 
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={isProcessing || !stripe}
            >
              {isProcessing ? (
                <>
                  <Smartphone className="h-4 w-4 mr-2 animate-pulse" />
                  Processing...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 mr-2" />
                  Pay ₹{paymentData.amount}
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Success */}
      {step === 4 && (
        <div className="text-center space-y-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          
          <div>
            <h3 className="text-xl font-bold text-green-600 mb-2">Payment Successful!</h3>
            <p className="text-gray-600">Your payment has been processed successfully</p>
          </div>

          <Card className="bg-gray-50">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Amount Paid:</span>
                <span className="font-bold">₹{paymentData.amount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Merchant:</span>
                <span>{paymentData.merchantName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Payment Method:</span>
                <span>Credit/Debit Card</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Time:</span>
                <span>{new Date().toLocaleTimeString()}</span>
              </div>
            </CardContent>
          </Card>

          <Button onClick={onClose} className="w-full">
            Done
          </Button>
        </div>
      )}
    </div>
  );
};

const EnhancedCardPayment: React.FC<EnhancedCardPaymentProps> = ({
  open,
  onClose,
  userId,
  onTransactionComplete
}) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-blue-600" />
            Card Payment
          </DialogTitle>
        </DialogHeader>

        <Elements stripe={stripePromise}>
          <CardPaymentForm
            userId={userId}
            onTransactionComplete={onTransactionComplete}
            onClose={onClose}
          />
        </Elements>
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedCardPayment;