import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import MPINModal from './MPINModal';
import { useSecurity } from '../../hooks/useSecurity';

interface SecurePaymentProps {
  onPaymentComplete: (paymentData: any) => void;
  onCancel: () => void;
}

const SecurePayment: React.FC<SecurePaymentProps> = ({ onPaymentComplete, onCancel }) => {
  const [paymentData, setPaymentData] = useState({
    amount: '',
    recipient: '',
    description: ''
  });
  const [showMPINModal, setShowMPINModal] = useState(false);
  const [riskScore, setRiskScore] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'details' | 'verification' | 'processing' | 'complete'>('details');

  const { analyzeTransactionRisk, validateMPIN, logSecurityEvent, sanitizeInput } = useSecurity();

  const handleInputChange = (field: string, value: string) => {
    const sanitizedValue = sanitizeInput(value);
    setPaymentData(prev => ({
      ...prev,
      [field]: sanitizedValue
    }));
  };

  const handleProceedToPayment = () => {
    const amount = parseFloat(paymentData.amount);
    
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (!paymentData.recipient.trim()) {
      alert('Please enter recipient details');
      return;
    }

    // Analyze transaction risk
    const risk = analyzeTransactionRisk(amount, 'general');
    setRiskScore(risk);

    logSecurityEvent('PAYMENT_INITIATED', {
      amount,
      recipient: paymentData.recipient,
      riskScore: risk
    });

    setStep('verification');
    setShowMPINModal(true);
  };

  const handleMPINVerification = async (mpin: string): Promise<boolean> => {
    try {
      const isValid = await validateMPIN(mpin);
      
      if (isValid) {
        setShowMPINModal(false);
        setStep('processing');
        setIsProcessing(true);

        // Simulate payment processing
        setTimeout(() => {
          setIsProcessing(false);
          setStep('complete');
          
          logSecurityEvent('PAYMENT_COMPLETED', {
            amount: parseFloat(paymentData.amount),
            recipient: paymentData.recipient,
            riskScore
          });

          onPaymentComplete({
            ...paymentData,
            amount: parseFloat(paymentData.amount),
            riskScore,
            timestamp: new Date(),
            transactionId: `TXN${Date.now()}`
          });
        }, 3000);

        return true;
      }
      
      return false;
    } catch (error) {
      console.error('MPIN verification failed:', error);
      return false;
    }
  };

  const getRiskBadge = () => {
    if (riskScore >= 70) return <Badge variant="destructive">High Risk</Badge>;
    if (riskScore >= 40) return <Badge variant="secondary">Medium Risk</Badge>;
    return <Badge variant="outline" className="text-green-600">Low Risk</Badge>;
  };

  const getRiskColor = () => {
    if (riskScore >= 70) return 'border-red-500 bg-red-50';
    if (riskScore >= 40) return 'border-orange-500 bg-orange-50';
    return 'border-green-500 bg-green-50';
  };

  if (step === 'processing') {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="p-6 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold mb-2">Processing Payment</h3>
          <p className="text-gray-600">Please wait while we securely process your transaction...</p>
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 text-blue-800">
              <Shield className="h-4 w-4" />
              <span className="text-sm">Secured by UniPay</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === 'complete') {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="p-6 text-center">
          <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-green-800">Payment Successful!</h3>
          <p className="text-gray-600 mb-4">
            ₹{paymentData.amount} has been sent to {paymentData.recipient}
          </p>
          <div className="space-y-2 text-sm text-gray-600">
            <p>Transaction ID: TXN{Date.now()}</p>
            <p>Security Score: {getRiskBadge()}</p>
          </div>
          <Button onClick={() => window.location.reload()} className="mt-4 w-full">
            Done
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Secure Payment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              value={paymentData.amount}
              onChange={(e) => handleInputChange('amount', e.target.value)}
              placeholder="Enter amount"
              min="1"
              max="50000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipient">Recipient</Label>
            <Input
              id="recipient"
              value={paymentData.recipient}
              onChange={(e) => handleInputChange('recipient', e.target.value)}
              placeholder="Enter recipient name or UPI ID"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              value={paymentData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Payment description"
            />
          </div>

          {step === 'verification' && riskScore > 0 && (
            <Alert className={getRiskColor()}>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>Risk Assessment: {getRiskBadge()}</span>
                  <span className="text-sm">Score: {riskScore}/100</span>
                </div>
                {riskScore >= 70 && (
                  <p className="text-sm mt-1">
                    This transaction has been flagged for additional security verification.
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3">
            <Button variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleProceedToPayment} 
              className="flex-1"
              disabled={!paymentData.amount || !paymentData.recipient}
            >
              Proceed to Pay
            </Button>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
              <Shield className="h-4 w-4" />
              <span>Protected by 256-bit SSL encryption</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <MPINModal
        isOpen={showMPINModal}
        onClose={() => {
          setShowMPINModal(false);
          setStep('details');
        }}
        onVerify={handleMPINVerification}
        title="Authorize Payment"
        description={`Enter your MPIN to authorize payment of ₹${paymentData.amount} to ${paymentData.recipient}`}
      />
    </>
  );
};

export default SecurePayment;