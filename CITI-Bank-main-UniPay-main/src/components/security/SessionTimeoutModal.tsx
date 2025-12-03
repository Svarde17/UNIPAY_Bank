import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock } from 'lucide-react';

interface SessionTimeoutModalProps {
  isOpen: boolean;
  onExtend: () => void;
  onLogout: () => void;
}

const SessionTimeoutModal: React.FC<SessionTimeoutModalProps> = ({
  isOpen,
  onExtend,
  onLogout
}) => {
  const [countdown, setCountdown] = useState(120); // 2 minutes

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          onLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, onLogout]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-600">
            <AlertTriangle className="h-5 w-5" />
            Session Timeout Warning
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-lg border border-orange-200">
            <Clock className="h-8 w-8 text-orange-500" />
            <div>
              <p className="font-medium text-orange-800">
                Your session will expire in:
              </p>
              <p className="text-2xl font-bold text-orange-600">
                {formatTime(countdown)}
              </p>
            </div>
          </div>
          
          <p className="text-gray-600 text-sm">
            For your security, you will be automatically logged out due to inactivity. 
            Click "Stay Logged In" to extend your session.
          </p>
          
          <div className="flex gap-3">
            <Button 
              onClick={onExtend}
              className="flex-1"
            >
              Stay Logged In
            </Button>
            <Button 
              variant="outline" 
              onClick={onLogout}
              className="flex-1"
            >
              Logout Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SessionTimeoutModal;