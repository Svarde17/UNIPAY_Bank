import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Phone } from 'lucide-react';
import OTPVerification from './OTPVerification';

interface MobileVerificationProps {
  onVerified: (mobile: string) => void;
}

const MobileVerification: React.FC<MobileVerificationProps> = ({ onVerified }) => {
  const [mobile, setMobile] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showOTPScreen, setShowOTPScreen] = useState(false);
  const [verifiedMobile, setVerifiedMobile] = useState('');
  const { toast } = useToast();

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!mobile || mobile.length !== 10) {
      toast({
        title: "Invalid Mobile Number",
        description: "Please enter a valid 10-digit US mobile number",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch('http://localhost:5000/api/otp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mobile }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "OTP Sent",
          description: `OTP has been sent to ${result.mobile}`,
        });
        setVerifiedMobile(result.mobile);
        setShowOTPScreen(true);
      } else {
        toast({
          title: "Failed to Send OTP",
          description: result.error || "Please try again later",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send OTP. Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleOTPVerified = (verifiedMobile: string) => {
    onVerified(verifiedMobile);
  };

  const handleBackToMobile = () => {
    setShowOTPScreen(false);
    setVerifiedMobile('');
  };

  if (showOTPScreen) {
    return (
      <OTPVerification
        mobile={verifiedMobile}
        onVerified={handleOTPVerified}
        onBack={handleBackToMobile}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mb-4">
          <Phone className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold">Verify Mobile Number</h1>
        <p className="text-muted-foreground">
          Enter your mobile number to receive an OTP for verification
        </p>
      </div>

      <form onSubmit={handleSendOTP} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mobile">Mobile Number</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="mobile"
              type="tel"
              placeholder="Enter 10-digit US number (e.g., 8378852800)"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="pl-10"
              maxLength={10}
              disabled={isSending}
              required
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Enter a US mobile number. We'll send you a 6-digit OTP via SMS.
          </p>
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={isSending || mobile.length !== 10}
        >
          {isSending ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending OTP...
            </div>
          ) : (
            "Send OTP"
          )}
        </Button>
      </form>

      <div className="text-center">
        <p className="text-xs text-muted-foreground">
          By proceeding, you agree to receive SMS messages from UniPay
        </p>
      </div>
    </div>
  );
};

export default MobileVerification;