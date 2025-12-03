import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  AlertTriangle, 
  Shield, 
  Phone, 
  Mail, 
  Clock,
  CheckCircle
} from 'lucide-react';

interface HighRiskAlertProps {
  amount: number;
  verificationId: string;
  estimatedTime?: string;
  onClose?: () => void;
}

export const HighRiskAlert: React.FC<HighRiskAlertProps> = ({
  amount,
  verificationId,
  estimatedTime = '24 hours',
  onClose
}) => {
  return (
    <Card className="border-red-200 bg-red-50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center space-x-2 text-red-800">
          <AlertTriangle className="h-5 w-5" />
          <span>High-Risk Transaction Alert</span>
          <Badge className="bg-red-100 text-red-800 ml-auto">Security Check Required</Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <Alert className="border-red-300 bg-red-100">
          <Shield className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Transaction Amount: ₹{amount.toLocaleString()}</strong>
            <br />
            For your security, transactions above ₹50,000 require additional verification.
          </AlertDescription>
        </Alert>

        <div className="bg-white p-4 rounded-lg border border-red-200">
          <h4 className="font-semibold text-red-800 mb-3">What happens next?</h4>
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-blue-600">1</span>
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-900">Security Team Contact</p>
                <p className="text-gray-600">Our team will call you within {estimatedTime} to verify this transaction</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-blue-600">2</span>
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-900">Identity Verification</p>
                <p className="text-gray-600">You'll need to confirm your identity and transaction details</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle className="h-3 w-3 text-green-600" />
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-900">Transaction Processing</p>
                <p className="text-gray-600">Once verified, your transaction will be processed immediately</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
          <div className="flex items-center space-x-2 mb-2">
            <Clock className="h-4 w-4 text-yellow-600" />
            <span className="font-medium text-yellow-800">Verification Details</span>
          </div>
          <div className="text-sm text-yellow-700 space-y-1">
            <p><strong>Verification ID:</strong> {verificationId}</p>
            <p><strong>Estimated Time:</strong> {estimatedTime}</p>
            <p><strong>Contact Methods:</strong> Phone call and email notification</p>
          </div>
        </div>

        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-800 mb-2 flex items-center space-x-2">
            <Phone className="h-4 w-4" />
            <span>Important Security Information</span>
          </h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Keep your phone accessible for our security team's call</li>
            <li>• Have your government ID ready for verification</li>
            <li>• Never share OTP or passwords with anyone</li>
            <li>• If you didn't initiate this transaction, contact us immediately</li>
          </ul>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center space-x-1">
              <Phone className="h-4 w-4" />
              <span>1800-123-4567</span>
            </div>
            <div className="flex items-center space-x-1">
              <Mail className="h-4 w-4" />
              <span>security@unipay.com</span>
            </div>
          </div>
          
          {onClose && (
            <Button onClick={onClose} variant="outline" size="sm">
              I Understand
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};