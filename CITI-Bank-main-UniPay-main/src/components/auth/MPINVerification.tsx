import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Lock } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface MPINVerificationProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
  amount: number;
  userId: string;
}

const MPINVerification: React.FC<MPINVerificationProps> = ({ 
  open, 
  onClose, 
  onVerified, 
  amount, 
  userId 
}) => {
  const [mpin, setMpin] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyAndAddMoney = async () => {
    if (mpin.length !== 4) {
      toast({ title: "Please enter 4-digit MPIN", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      // Get current user's email from Firebase Auth
      const { auth } = await import('@/firebase/firebaseConfig');
      const currentUser = auth.currentUser;
      const userEmail = currentUser?.email || null;
      
      console.log('Sending add-money request with email:', userEmail);
      
      const response = await fetch('http://localhost:5000/api/mpin/add-money', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount,
          mpin,
          userEmail
        })
      });

      const result = await response.json();
      if (result.success) {
        toast({ 
          title: "Money Added Successfully!", 
          description: `₹${amount} added to your account` 
        });
        onVerified();
        onClose();
        setMpin('');
      } else {
        toast({ 
          title: "Transaction Failed", 
          description: result.error, 
          variant: "destructive" 
        });
      }
    } catch (error) {
      toast({ 
        title: "Transaction Failed", 
        description: "Please try again", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            Verify MPIN
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Secure Transaction</h3>
            <p className="text-gray-600">Adding ₹{amount} to your account</p>
          </div>

          <div>
            <Label htmlFor="mpin">Enter 4-Digit MPIN</Label>
            <Input
              id="mpin"
              type="password"
              placeholder="••••"
              value={mpin}
              onChange={(e) => setMpin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              maxLength={4}
              className="text-center text-2xl tracking-widest"
            />
          </div>

          <div className="bg-yellow-50 p-3 rounded-lg">
            <p className="text-sm text-yellow-800">
              <strong>Security Note:</strong> Your MPIN is required for all money transactions to ensure account security.
            </p>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={verifyAndAddMoney} 
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={loading || mpin.length !== 4}
            >
              {loading ? 'Verifying...' : 'Add Money'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MPINVerification;