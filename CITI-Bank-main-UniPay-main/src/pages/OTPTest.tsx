import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import MobileVerification from '@/components/auth/MobileVerification';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';

const OTPTest = () => {
  const [isVerified, setIsVerified] = useState(false);
  const [verifiedMobile, setVerifiedMobile] = useState('');

  const handleVerified = (mobile: string) => {
    setVerifiedMobile(mobile);
    setIsVerified(true);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center space-x-2 mb-8">
          <div className="h-10 w-10 rounded-md bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
            <span className="text-white font-bold text-xl">U</span>
          </div>
          <span className="font-bold text-2xl">UNI-PAY</span>
        </Link>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">
              {isVerified ? 'Mobile Verified!' : 'OTP Verification Test'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isVerified ? (
              <div className="text-center space-y-4">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                <div>
                  <h3 className="text-lg font-semibold text-green-700">
                    Verification Successful!
                  </h3>
                  <p className="text-sm text-gray-600 mt-2">
                    Mobile number {verifiedMobile} has been verified successfully.
                  </p>
                </div>
                <div className="pt-4 space-y-2">
                  <Link
                    to="/login"
                    className="block w-full bg-primary text-white text-center py-2 px-4 rounded-md hover:bg-primary/90 transition-colors"
                  >
                    Go to Login
                  </Link>
                  <button
                    onClick={() => {
                      setIsVerified(false);
                      setVerifiedMobile('');
                    }}
                    className="block w-full bg-gray-200 text-gray-700 text-center py-2 px-4 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    Test Again
                  </button>
                </div>
              </div>
            ) : (
              <MobileVerification onVerified={handleVerified} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 text-center">
        <p className="text-sm text-gray-600">
          <Link to="/" className="text-primary hover:text-primary/80">
            ← Back to Home
          </Link>
        </p>
      </div>
    </div>
  );
};

export default OTPTest;