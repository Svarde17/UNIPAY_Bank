import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { QrCode, Camera, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import QRCode from 'qrcode.react';

interface QRPaymentModalProps {
  open: boolean;
  onClose: () => void;
}

const QRPaymentModal: React.FC<QRPaymentModalProps> = ({ open, onClose }) => {
  const [mode, setMode] = useState<'generate' | 'scan'>('generate');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [qrData, setQrData] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const { toast } = useToast();

  const generateQR = () => {
    if (!amount) {
      toast({
        title: "Amount Required",
        description: "Please enter an amount to generate QR code",
        variant: "destructive"
      });
      return;
    }

    const upiString = `upi://pay?pa=merchant@upi&pn=UniPay&am=${amount}&tn=${description || 'Payment'}&cu=INR`;
    setQrData(upiString);
    
    toast({
      title: "QR Code Generated",
      description: "Share this QR code to receive payment",
    });
  };

  const handleScanQR = () => {
    setIsScanning(true);
    // Simulate QR scanning
    setTimeout(() => {
      setIsScanning(false);
      toast({
        title: "QR Code Scanned",
        description: "Payment details loaded successfully",
      });
      // Simulate scanned data
      setAmount('299');
      setDescription('Coffee Shop Payment');
    }, 2000);
  };

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setQrData('');
    setMode('generate');
    setIsScanning(false);
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-blue-600" />
            QR Code Payment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Mode Selection */}
          <div className="flex gap-2">
            <Button
              variant={mode === 'generate' ? 'default' : 'outline'}
              onClick={() => setMode('generate')}
              className="flex-1"
            >
              Generate QR
            </Button>
            <Button
              variant={mode === 'scan' ? 'default' : 'outline'}
              onClick={() => setMode('scan')}
              className="flex-1"
            >
              Scan QR
            </Button>
          </div>

          {mode === 'generate' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    placeholder="Payment for..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <Button onClick={generateQR} className="w-full">
                Generate QR Code
              </Button>

              {qrData && (
                <Card className="p-6 text-center">
                  <CardContent className="p-0">
                    <div className="bg-white p-4 rounded-lg inline-block mb-4">
                      <QRCode value={qrData} size={200} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-semibold">Payment QR Code</h3>
                      <p className="text-sm text-gray-600">
                        Amount: ₹{amount}
                      </p>
                      {description && (
                        <p className="text-sm text-gray-600">
                          {description}
                        </p>
                      )}
                      <Badge className="bg-green-100 text-green-800">
                        Ready to Scan
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {mode === 'scan' && (
            <div className="space-y-4">
              <Card className="p-8 text-center border-dashed border-2">
                <CardContent className="p-0">
                  {isScanning ? (
                    <div className="space-y-4">
                      <div className="animate-pulse">
                        <Camera className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                      </div>
                      <h3 className="font-semibold">Scanning QR Code...</h3>
                      <p className="text-sm text-gray-600">
                        Point your camera at the QR code
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <QrCode className="h-16 w-16 text-gray-400 mx-auto" />
                      <h3 className="font-semibold">Scan QR Code</h3>
                      <p className="text-sm text-gray-600">
                        Click below to start scanning
                      </p>
                      <div className="flex gap-2 justify-center">
                        <Button onClick={handleScanQR} className="flex items-center gap-2">
                          <Camera className="h-4 w-4" />
                          Open Camera
                        </Button>
                        <Button variant="outline" className="flex items-center gap-2">
                          <Upload className="h-4 w-4" />
                          Upload Image
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {amount && mode === 'scan' && (
                <Card className="p-4 bg-blue-50 border-blue-200">
                  <CardContent className="p-0">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                      <div>
                        <h3 className="font-semibold">Payment Details Scanned</h3>
                        <p className="text-sm text-gray-600">
                          Amount: ₹{amount} • {description}
                        </p>
                      </div>
                    </div>
                    <Button className="w-full mt-4 bg-gradient-to-r from-blue-600 to-purple-600">
                      Proceed to Pay ₹{amount}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Security Notice */}
          <div className="bg-gray-50 p-3 rounded-lg text-center">
            <p className="text-xs text-gray-600">
              🔒 All QR payments are secured with 256-bit encryption
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QRPaymentModal;