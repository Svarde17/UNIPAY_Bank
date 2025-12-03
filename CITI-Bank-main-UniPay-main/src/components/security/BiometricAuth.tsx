import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Fingerprint, Eye, Shield, AlertTriangle } from 'lucide-react';

interface BiometricAuthProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onFallback: () => void;
  title?: string;
  description?: string;
}

const BiometricAuth: React.FC<BiometricAuthProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onFallback,
  title = "Biometric Authentication",
  description = "Use your fingerprint or face ID to authenticate"
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState('');
  const [biometricType, setBiometricType] = useState<'fingerprint' | 'face' | 'none'>('none');

  useEffect(() => {
    if (isOpen) {
      checkBiometricSupport();
    }
  }, [isOpen]);

  const checkBiometricSupport = async () => {
    try {
      // Check if Web Authentication API is supported
      if (!window.PublicKeyCredential) {
        setBiometricType('none');
        return;
      }

      // Check for biometric support
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (available) {
        // Simulate detection of biometric type
        setBiometricType('fingerprint'); // Could be 'face' based on device
      } else {
        setBiometricType('none');
      }
    } catch (error) {
      setBiometricType('none');
    }
  };

  const handleBiometricAuth = async () => {
    setIsAuthenticating(true);
    setError('');

    try {
      // Simulate biometric authentication
      // In production, this would use WebAuthn API
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate success (90% success rate)
      if (Math.random() > 0.1) {
        setIsAuthenticating(false);
        onSuccess();
      } else {
        throw new Error('Biometric authentication failed');
      }
    } catch (error) {
      setIsAuthenticating(false);
      setError('Biometric authentication failed. Please try again or use PIN.');
    }
  };

  const getBiometricIcon = () => {
    switch (biometricType) {
      case 'fingerprint':
        return <Fingerprint className="h-16 w-16 text-blue-600" />;
      case 'face':
        return <Eye className="h-16 w-16 text-blue-600" />;
      default:
        return <Shield className="h-16 w-16 text-gray-400" />;
    }
  };

  const getBiometricText = () => {
    switch (biometricType) {
      case 'fingerprint':
        return 'Touch the fingerprint sensor';
      case 'face':
        return 'Look at the camera';
      default:
        return 'Biometric authentication not available';
    }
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
        
        <div className="space-y-6">
          <p className="text-sm text-gray-600 text-center">
            {description}
          </p>
          
          <div className="flex flex-col items-center space-y-4">
            <div className={`p-6 rounded-full ${isAuthenticating ? 'animate-pulse bg-blue-100' : 'bg-gray-100'}`}>
              {getBiometricIcon()}
            </div>
            
            <div className="text-center">
              <p className="font-medium text-gray-800">
                {isAuthenticating ? 'Authenticating...' : getBiometricText()}
              </p>
              {biometricType !== 'none' && !isAuthenticating && (
                <p className="text-sm text-gray-500 mt-1">
                  Tap the button below to start authentication
                </p>
              )}
            </div>
          </div>

          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-3">
            {biometricType !== 'none' ? (
              <Button
                onClick={handleBiometricAuth}
                disabled={isAuthenticating}
                className="w-full"
              >
                {isAuthenticating ? 'Authenticating...' : `Use ${biometricType === 'fingerprint' ? 'Fingerprint' : 'Face ID'}`}
              </Button>
            ) : (
              <Alert className="border-orange-200 bg-orange-50">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  Biometric authentication is not available on this device.
                </AlertDescription>
              </Alert>
            )}
            
            <Button
              variant="outline"
              onClick={onFallback}
              className="w-full"
            >
              Use PIN Instead
            </Button>
            
            <Button
              variant="ghost"
              onClick={onClose}
              className="w-full"
            >
              Cancel
            </Button>
          </div>

          <div className="text-center">
            <p className="text-xs text-gray-500">
              Your biometric data is stored securely on your device and never shared.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BiometricAuth;