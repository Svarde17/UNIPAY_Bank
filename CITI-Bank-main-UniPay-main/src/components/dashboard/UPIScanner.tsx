import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QrCode, Copy, CheckCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import { useBankAccount } from '@/hooks/useBankAccount';

interface UPIScannerProps {
  open: boolean;
  onClose: () => void;
}

const UPIScanner: React.FC<UPIScannerProps> = ({ open, onClose }) => {
  const [amount, setAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { account, addMoney } = useBankAccount();
  const { toast } = useToast();

  const upiId = 'sahilvarde17-1@oksbi';
  const qrData = `upi://pay?pa=${upiId}&pn=UniPay&am=${amount}&tn=Add Money to UniPay&cu=INR`;

  const copyUPI = () => {
    navigator.clipboard.writeText(upiId);
    toast({
      title: "UPI ID Copied",
      description: "UPI ID has been copied to clipboard",
    });
  };

  const simulatePayment = async () => {
    if (!amount || !account) return;
    
    setIsProcessing(true);
    
    // Simulate payment processing
    setTimeout(async () => {
      try {
        await addMoney(Number(amount));
        toast({
          title: "Money Added Successfully!",
          description: `₹${amount} has been added to your account`,
        });
        setAmount('');
        onClose();
      } catch (error) {
        toast({
          title: "Payment Failed",
          description: "Please try again",
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
      }
    }, 3000);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-blue-600" />
            Add Money to Account
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isProcessing}
            />
          </div>

          {amount && (
            <div className="text-center space-y-4">
              <div className="bg-white p-4 rounded-lg border">
                <QRCodeSVG value={qrData} size={200} />
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-gray-600">Scan QR or use UPI ID:</p>
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                  <span className="font-mono text-sm flex-1">{upiId}</span>
                  <Button size="sm" variant="outline" onClick={copyUPI}>
                    <Copy size={16} />
                  </Button>
                </div>
              </div>

              <Button 
                onClick={simulatePayment} 
                disabled={isProcessing}
                className="w-full"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} className="mr-2" />
                    Simulate Payment
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UPIScanner;