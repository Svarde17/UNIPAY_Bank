import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, Eye, EyeOff } from 'lucide-react';

interface MPINModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (mpin: string) => Promise<boolean>;
  title?: string;
  description?: string;
}

const MPINModal: React.FC<MPINModalProps> = ({
  isOpen,
  onClose,
  onVerify,
  title = "Enter Transaction PIN",
  description = "Please enter your 6-digit MPIN to authorize this transaction"
}) => {
  const [mpin, setMpin] = useState('');
  const [showMpin, setShowMpin] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (mpin.length !== 6) {
      setError('MPIN must be 6 digits');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      const isValid = await onVerify(mpin);
      
      if (isValid) {
        setMpin('');
        setAttempts(0);
        onClose();
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        
        if (newAttempts >= 3) {
          setError('Too many failed attempts. Account temporarily locked.');
          setTimeout(() => {
            onClose();
          }, 2000);
        } else {
          setError(`Invalid MPIN. ${3 - newAttempts} attempts remaining.`);
        }
        setMpin('');
      }
    } catch (error: any) {
      setError(error.message || 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleMpinChange = (value: string) => {
    const numericValue = value.replace(/\D/g, '').slice(0, 6);
    setMpin(numericValue);
    setError('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            {title}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-600">
            {description}
          </p>
          
          <div className="space-y-2">
            <div className="relative">
              <Input
                type={showMpin ? 'text' : 'password'}
                value={mpin}
                onChange={(e) => handleMpinChange(e.target.value)}
                placeholder="Enter 6-digit MPIN"
                className="pr-10 text-center text-lg tracking-widest"
                maxLength={6}
                disabled={isVerifying || attempts >= 3}
              />
              <button
                type="button"
                onClick={() => setShowMpin(!showMpin)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                {showMpin ? (
                  <EyeOff className="h-4 w-4 text-gray-400" />
                ) : (
                  <Eye className="h-4 w-4 text-gray-400" />
                )}
              </button>
            </div>
            
            {error && (
              <p className="text-sm text-red-600 text-center">
                {error}
              </p>
            )}
          </div>
          
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isVerifying}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={mpin.length !== 6 || isVerifying || attempts >= 3}
            >
              {isVerifying ? 'Verifying...' : 'Verify'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MPINModal;