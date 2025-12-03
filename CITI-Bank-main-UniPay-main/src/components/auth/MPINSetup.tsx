import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Eye, EyeOff } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface MPINSetupProps {
  open: boolean;
  onClose: () => void;
  onMPINCreated: (userData: any) => void;
}

const MPINSetup: React.FC<MPINSetupProps> = ({ open, onClose, onMPINCreated }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    mpin: '',
    confirmMpin: ''
  });
  const [showMpin, setShowMpin] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep1 = () => {
    if (!formData.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return false;
    }
    if (!formData.email.includes('@')) {
      toast({ title: "Valid email is required", variant: "destructive" });
      return false;
    }
    if (formData.mobile.length !== 10) {
      toast({ title: "Valid 10-digit mobile number is required", variant: "destructive" });
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (formData.mpin.length !== 4) {
      toast({ title: "MPIN must be 4 digits", variant: "destructive" });
      return false;
    }
    if (formData.mpin !== formData.confirmMpin) {
      toast({ title: "MPIN does not match", variant: "destructive" });
      return false;
    }
    return true;
  };

  const createAccount = async () => {
    if (!validateStep2()) return;
    
    setLoading(true);
    try {
      const userId = `user_${Date.now()}`;
      const response = await fetch('http://localhost:5000/api/mpin/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          mpin: formData.mpin,
          email: formData.email,
          name: formData.name,
          mobile: formData.mobile
        })
      });

      const result = await response.json();
      if (result.success) {
        localStorage.setItem('userId', userId);
        localStorage.setItem('userEmail', formData.email);
        onMPINCreated(result.user);
        toast({ title: "Account created successfully!" });
        onClose();
      } else {
        toast({ title: "Error creating account", description: result.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error creating account", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Create UniPay Account
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold mb-2">Personal Details</h3>
              <p className="text-gray-600 text-sm">Enter your details to create account</p>
            </div>

            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                placeholder="Enter 10-digit mobile number"
                value={formData.mobile}
                onChange={(e) => handleInputChange('mobile', e.target.value)}
                maxLength={10}
              />
            </div>

            <Button 
              onClick={() => validateStep1() && setStep(2)} 
              className="w-full"
              disabled={!formData.name || !formData.email || !formData.mobile}
            >
              Continue to MPIN Setup
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold mb-2">Create MPIN</h3>
              <p className="text-gray-600 text-sm">Set a 4-digit MPIN for secure transactions</p>
            </div>

            <div>
              <Label htmlFor="mpin">Create 4-Digit MPIN</Label>
              <div className="relative">
                <Input
                  id="mpin"
                  type={showMpin ? "text" : "password"}
                  placeholder="Enter 4-digit MPIN"
                  value={formData.mpin}
                  onChange={(e) => handleInputChange('mpin', e.target.value.replace(/\D/g, '').slice(0, 4))}
                  maxLength={4}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowMpin(!showMpin)}
                >
                  {showMpin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="confirmMpin">Confirm MPIN</Label>
              <Input
                id="confirmMpin"
                type="password"
                placeholder="Re-enter 4-digit MPIN"
                value={formData.confirmMpin}
                onChange={(e) => handleInputChange('confirmMpin', e.target.value.replace(/\D/g, '').slice(0, 4))}
                maxLength={4}
              />
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="font-medium text-blue-800">MPIN Security</span>
              </div>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Use a unique 4-digit combination</li>
                <li>• Don't share your MPIN with anyone</li>
                <li>• Required for all money transactions</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={createAccount} 
                className="flex-1"
                disabled={loading || formData.mpin.length !== 4 || formData.mpin !== formData.confirmMpin}
              >
                {loading ? 'Creating...' : 'Create Account'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MPINSetup;