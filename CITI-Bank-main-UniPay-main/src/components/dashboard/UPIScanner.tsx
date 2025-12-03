import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QrCode, Copy, CheckCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '@/hooks/use-toast';
import MPINVerification from '@/components/auth/MPINVerification';
import MPINSetup from '@/components/auth/MPINSetup';

interface UPIScannerProps {
  open: boolean;
  onClose: () => void;
}

const UPIScanner: React.FC<UPIScannerProps> = ({ open, onClose }) => {
  const [amount, setAmount] = useState('');
  const [showMPINVerification, setShowMPINVerification] = useState(false);
  const [showMPINSetup, setShowMPINSetup] = useState(false);
  const [userAccount, setUserAccount] = useState(null);
  const { toast } = useToast();
  const userId = localStorage.getItem('userId') || null;
  
  // Check if user has account with MPIN
  React.useEffect(() => {
    const checkUserAccount = async () => {
      console.log('Checking user account, userId:', userId);
      
      if (!userId) {
        console.log('No userId, setting userAccount to null');
        setUserAccount(null);
        return;
      }
      
      try {
        const response = await fetch(`http://localhost:5000/api/users/${userId}`);
        const result = await response.json();
        console.log('User account check result:', result);
        if (result.success) {
          setUserAccount(result.user);
        } else {
          setUserAccount(null);
        }
      } catch (error) {
        console.error('Error checking user account:', error);
        setUserAccount(null);
      }
    };
    
    if (open) {
      checkUserAccount();
    }
  }, [open, userId]);

  const upiId = 'sahilvarde17-1@oksbi';
  const qrData = `upi://pay?pa=${upiId}&pn=UniPay&am=${amount}&tn=Add Money to UniPay&cu=INR`;

  const copyUPI = () => {
    navigator.clipboard.writeText(upiId);
    toast({
      title: "UPI ID Copied",
      description: "UPI ID has been copied to clipboard",
    });
  };

  const handleAddMoney = () => {
    console.log('Add Money clicked:', { amount, userId, userAccount });
    
    if (!amount) {
      toast({ title: "Please enter amount", variant: "destructive" });
      return;
    }
    
    // Always show MPIN setup for new users or users without MPIN
    if (!userId || !userAccount || !userAccount.mpinCreated) {
      console.log('Showing MPIN Setup');
      setShowMPINSetup(true);
      return;
    }
    
    console.log('Showing MPIN Verification');
    setShowMPINVerification(true);
  };
  
  const handleMPINCreated = (userData: any) => {
    setUserAccount(userData);
    setShowMPINVerification(true);
  };
  
  const handleMoneyAdded = () => {
    setAmount('');
    onClose();
    // Refresh page to show updated balance
    window.location.reload();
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
              disabled={false}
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
                onClick={handleAddMoney}
                className="w-full"
              >
                <CheckCircle size={16} className="mr-2" />
                Add Money
              </Button>
            </div>
          )}
          
          {/* For new users without amount, show direct create account button */}
          {!amount && !userId && (
            <div className="text-center">
              <p className="text-gray-600 mb-4">Create your account to get started</p>
              <Button 
                onClick={() => setShowMPINSetup(true)}
                className="w-full"
              >
                <CheckCircle size={16} className="mr-2" />
                Create Account
              </Button>
            </div>
          )}
        </div>
        
        <MPINSetup 
          open={showMPINSetup}
          onClose={() => setShowMPINSetup(false)}
          onMPINCreated={handleMPINCreated}
        />
        
        {userId && (
          <MPINVerification 
            open={showMPINVerification}
            onClose={() => setShowMPINVerification(false)}
            onVerified={handleMoneyAdded}
            amount={parseFloat(amount) || 0}
            userId={userId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default UPIScanner;