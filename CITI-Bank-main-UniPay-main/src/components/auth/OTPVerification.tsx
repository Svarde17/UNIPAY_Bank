import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Phone, Shield } from 'lucide-react';

interface OTPVerificationProps {
  mobile: string;
  onVerified: (mobile: string) => void;
  onBack: () => void;
}

const OTPVerification: React.FC<OTPVerificationProps> = ({ mobile, onVerified, onBack }) => {
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otp || otp.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter a 6-digit OTP",
        variant: "destructive",
      });
      return;
    }

    setIsVerifying(true);

    try {
      const response = await fetch('http://localhost:5000/api/otp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobile,
          otp
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Success",
          description: "Mobile number verified successfully!",
        });
        onVerified(mobile);
      } else {
        toast({
          title: "Verification Failed",
          description: result.error || "Invalid OTP. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to verify OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    setIsResending(true);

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
          description: "A new OTP has been sent to your mobile number",
        });
        setCountdown(60);
        setCanResend(false);
        setOtp('');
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
        description: "Failed to resend OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto w-16 h-16 bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl flex items-center justify-center mb-4">
          <Shield className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold">Verify Your Mobile</h1>
        <p className="text-muted-foreground">
          We've sent a 6-digit OTP to
        </p>
        <div className="flex items-center justify-center gap-2 text-sm font-medium">
          <Phone className="h-4 w-4" />
          {mobile}
        </div>
      </div>

      <form onSubmit={handleVerifyOTP} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="otp">Enter OTP</Label>
          <Input
            id="otp"
            type="text"
            placeholder="000000"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="text-center text-lg tracking-widest"
            maxLength={6}
            disabled={isVerifying}
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={isVerifying || otp.length !== 6}
        >
          {isVerifying ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying...
            </div>
          ) : (
            "Verify OTP"
          )}
        </Button>
      </form>

      <div className="text-center space-y-2">
        <p className="text-sm text-muted-foreground">
          Didn't receive the OTP?
        </p>
        {canResend ? (
          <Button
            variant="link"
            onClick={handleResendOTP}
            disabled={isResending}
            className="p-0 h-auto"
          >
            {isResending ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                Sending...
              </div>
            ) : (
              "Resend OTP"
            )}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Resend OTP in {countdown}s
          </p>
        )}
      </div>

      <Button
        variant="outline"
        onClick={onBack}
        className="w-full"
        disabled={isVerifying || isResending}
      >
        Change Mobile Number
      </Button>
    </div>
  );
};

export default OTPVerification;