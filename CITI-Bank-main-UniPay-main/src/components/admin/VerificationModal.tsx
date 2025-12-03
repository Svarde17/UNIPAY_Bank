import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Phone, 
  Mail, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Clock,
  User
} from 'lucide-react';

interface VerificationModalProps {
  transaction: {
    id: string;
    userId: string;
    amount: number;
    userDetails: {
      name: string;
      email: string;
      mobile: string;
    };
    verificationAttempts: number;
    maxAttempts: number;
  };
  adminId: string;
  onClose: () => void;
}

export const VerificationModal: React.FC<VerificationModalProps> = ({
  transaction,
  adminId,
  onClose
}) => {
  const [verificationMethod, setVerificationMethod] = useState<'call' | 'email' | null>(null);
  const [verificationResult, setVerificationResult] = useState<'success' | 'no_response' | 'failed' | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerificationAttempt = async () => {
    if (!verificationMethod || !verificationResult) return;

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/high-risk/${transaction.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: verificationMethod,
          result: verificationResult,
          notes,
          adminId
        })
      });

      if (response.ok) {
        onClose();
      }
    } catch (error) {
      console.error('Verification error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualApproval = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/high-risk/${transaction.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId,
          reason: notes || 'Manual approval by admin'
        })
      });

      if (response.ok) {
        onClose();
      }
    } catch (error) {
      console.error('Approval error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/high-risk/${transaction.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId,
          reason: notes || 'Rejected by admin'
        })
      });

      if (response.ok) {
        onClose();
      }
    } catch (error) {
      console.error('Rejection error:', error);
    } finally {
      setLoading(false);
    }
  };

  const attemptsRemaining = transaction.maxAttempts - transaction.verificationAttempts;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <span>Verify High-Risk Transaction</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Transaction Details */}
          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
            <h3 className="font-semibold text-red-800 mb-2">Transaction Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-red-600 font-medium">Amount:</span>
                <span className="ml-2 text-red-800 font-bold">₹{transaction.amount.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-red-600 font-medium">Transaction ID:</span>
                <span className="ml-2 text-red-800">{transaction.id}</span>
              </div>
            </div>
          </div>

          {/* User Information */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-3">Customer Information</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <User className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">{transaction.userDetails.name}</p>
                  <p className="text-sm text-gray-600">User ID: {transaction.userId}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Phone className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">{transaction.userDetails.mobile}</p>
                  <p className="text-sm text-gray-600">Primary contact number</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">{transaction.userDetails.email}</p>
                  <p className="text-sm text-gray-600">Registered email address</p>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Status */}
          <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-800">
                Verification Attempts: {transaction.verificationAttempts}/{transaction.maxAttempts}
              </span>
            </div>
            <Badge variant={attemptsRemaining > 1 ? "default" : "destructive"}>
              {attemptsRemaining} attempts remaining
            </Badge>
          </div>

          {attemptsRemaining === 0 && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>Warning:</strong> Maximum verification attempts reached. Account will be frozen if this attempt fails.
              </AlertDescription>
            </Alert>
          )}

          {/* Verification Method Selection */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-800">Verification Method</h3>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={verificationMethod === 'call' ? 'default' : 'outline'}
                onClick={() => setVerificationMethod('call')}
                className="flex items-center space-x-2"
              >
                <Phone className="h-4 w-4" />
                <span>Phone Call</span>
              </Button>
              
              <Button
                variant={verificationMethod === 'email' ? 'default' : 'outline'}
                onClick={() => setVerificationMethod('email')}
                className="flex items-center space-x-2"
              >
                <Mail className="h-4 w-4" />
                <span>Email Verification</span>
              </Button>
            </div>
          </div>

          {/* Verification Result */}
          {verificationMethod && (
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-800">Verification Result</h3>
              <div className="grid grid-cols-3 gap-3">
                <Button
                  variant={verificationResult === 'success' ? 'default' : 'outline'}
                  onClick={() => setVerificationResult('success')}
                  className="flex items-center space-x-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>Verified</span>
                </Button>
                
                <Button
                  variant={verificationResult === 'no_response' ? 'default' : 'outline'}
                  onClick={() => setVerificationResult('no_response')}
                  className="flex items-center space-x-2"
                >
                  <Clock className="h-4 w-4" />
                  <span>No Response</span>
                </Button>
                
                <Button
                  variant={verificationResult === 'failed' ? 'default' : 'outline'}
                  onClick={() => setVerificationResult('failed')}
                  className="flex items-center space-x-2"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Failed</span>
                </Button>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Verification Notes (Required)
            </label>
            <Textarea
              placeholder="Enter details about the verification attempt, customer response, and any relevant information..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4 border-t">
            <Button
              onClick={handleVerificationAttempt}
              disabled={!verificationMethod || !verificationResult || !notes.trim() || loading}
              className="flex-1"
            >
              {loading ? 'Recording...' : 'Record Verification Attempt'}
            </Button>
            
            <Button
              onClick={handleManualApproval}
              disabled={!notes.trim() || loading}
              variant="outline"
              className="flex-1"
            >
              Manual Approve
            </Button>
            
            <Button
              onClick={handleReject}
              disabled={!notes.trim() || loading}
              variant="destructive"
              className="flex-1"
            >
              Reject Transaction
            </Button>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-800 mb-2">Verification Instructions</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Verify customer identity using government ID</li>
              <li>• Confirm transaction details and purpose</li>
              <li>• Ask security questions about account history</li>
              <li>• Document all customer responses thoroughly</li>
              <li>• If suspicious, reject and escalate to security team</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};