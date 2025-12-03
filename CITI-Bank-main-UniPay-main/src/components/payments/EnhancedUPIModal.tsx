import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { UPIService, UPI_APPS, UPIApp, UPITransaction } from '@/services/upiService';
import { 
  Smartphone, 
  QrCode, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader2,
  ArrowRight,
  Star,
  Search
} from 'lucide-react';
import Prism from '@/components/ui/Prism';

interface EnhancedUPIModalProps {
  open: boolean;
  onClose: () => void;
  onTransaction?: (transaction: any) => void;
  prefilledAmount?: number;
  prefilledMerchant?: string;
  prefilledUPI?: string;
}

const EnhancedUPIModal: React.FC<EnhancedUPIModalProps> = ({
  open,
  onClose,
  onTransaction,
  prefilledAmount,
  prefilledMerchant,
  prefilledUPI
}) => {
  const [amount, setAmount] = useState(prefilledAmount?.toString() || '');
  const [upiId, setUpiId] = useState(prefilledUPI || '');
  const [merchantName, setMerchantName] = useState(prefilledMerchant || '');
  const [note, setNote] = useState('');
  const [selectedApp, setSelectedApp] = useState<UPIApp | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTransaction, setCurrentTransaction] = useState<UPITransaction | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  const upiService = UPIService.getInstance();
  const popularMerchants = upiService.getPopularMerchants();

  const filteredMerchants = popularMerchants.filter(merchant =>
    merchant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    merchant.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (prefilledAmount) setAmount(prefilledAmount.toString());
    if (prefilledMerchant) setMerchantName(prefilledMerchant);
    if (prefilledUPI) setUpiId(prefilledUPI);
  }, [prefilledAmount, prefilledMerchant, prefilledUPI]);

  useEffect(() => {
    const handleTransactionUpdate = (transaction: UPITransaction) => {
      if (transaction.id === currentTransaction?.id) {
        setCurrentTransaction(transaction);
        setIsProcessing(false);
        
        if (transaction.status === 'success') {
          toast({
            title: "Payment Successful! 🎉",
            description: `₹${transaction.amount} paid to ${transaction.merchantName}`,
          });
          
          if (onTransaction) {
            onTransaction({
              id: transaction.id,
              amount: -transaction.amount,
              description: `UPI Payment to ${transaction.merchantName}`,
              merchant: transaction.merchantName,
              date: new Date(transaction.timestamp).toISOString(),
              status: 'Completed',
              type: 'UPI',
              transactionRef: transaction.transactionRef
            });
          }
          
          setTimeout(() => {
            onClose();
            resetForm();
          }, 2000);
        } else if (transaction.status === 'failed') {
          toast({
            title: "Payment Failed",
            description: "Transaction could not be completed. Please try again.",
            variant: "destructive"
          });
        }
      }
    };

    upiService.addTransactionListener(handleTransactionUpdate);
    return () => upiService.removeTransactionListener(handleTransactionUpdate);
  }, [currentTransaction, onTransaction, onClose, toast]);

  const handlePayment = async (app: UPIApp) => {
    if (!amount || !upiId || !merchantName) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    if (!upiService.validateUPIId(upiId)) {
      toast({
        title: "Invalid UPI ID",
        description: "Please enter a valid UPI ID (e.g., user@bank)",
        variant: "destructive"
      });
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount",
        variant: "destructive"
      });
      return;
    }

    // Check for high-risk transaction (₹50,000+)
    if (amountNum >= 50000) {
      toast({
        title: "🚨 High-Risk Transaction Detected",
        description: "Transactions above ₹50,000 require additional verification. Our security team will contact you within 24 hours.",
        variant: "destructive"
      });
      
      // Create high-risk transaction request
      try {
        const response = await fetch('http://localhost:5000/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: amountNum,
            userId: localStorage.getItem('userId') || 'user_default',
            merchantInfo: {
              name: merchantName,
              upi: upiId,
              category: 'UPI Transfer'
            }
          })
        });
        
        const data = await response.json();
        
        if (data.code === 'HIGH_RISK_VERIFICATION_REQUIRED') {
          toast({
            title: "Verification Required",
            description: `Transaction queued for verification. ID: ${data.verificationId}`,
          });
          onClose();
          return;
        }
      } catch (error) {
        console.error('High-risk check failed:', error);
      }
    }

    setIsProcessing(true);
    setSelectedApp(app);

    try {
      const transaction = await upiService.initiatePayment(
        app,
        amountNum,
        merchantName,
        upiId,
        note || `Payment to ${merchantName}`
      );

      setCurrentTransaction(transaction);
      
      toast({
        title: "Payment Initiated",
        description: `Opening ${app.name} for payment...`,
      });

    } catch (error) {
      setIsProcessing(false);
      toast({
        title: "Payment Failed",
        description: "Could not initiate payment. Please try again.",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    if (!prefilledAmount) setAmount('');
    if (!prefilledMerchant) setMerchantName('');
    if (!prefilledUPI) setUpiId('');
    setNote('');
    setSelectedApp(null);
    setIsProcessing(false);
    setCurrentTransaction(null);
    setSearchQuery('');
  };

  const selectMerchant = (merchant: any) => {
    setMerchantName(merchant.name);
    setUpiId(merchant.upi);
  };

  const quickAmounts = [100, 500, 1000, 2000, 5000];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-white" />
            </div>
            UPI Payment
          </DialogTitle>
        </DialogHeader>

        {isProcessing && currentTransaction ? (
          <div className="py-12 text-center space-y-6">
            <div className="relative w-32 h-32 mx-auto">
              <Prism 
                animationType="3drotate" 
                height={2} 
                baseWidth={3} 
                glow={1.5} 
                scale={2}
                hueShift={0.5}
                timeScale={1}
              />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <span className="text-lg font-medium">Processing Payment...</span>
              </div>
              
              <div className="text-sm text-muted-foreground">
                Waiting for confirmation from {selectedApp?.name}
              </div>
              
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 space-y-2">
                <div className="font-medium">Transaction Details</div>
                <div className="text-sm space-y-1">
                  <div>Amount: ₹{currentTransaction.amount.toLocaleString()}</div>
                  <div>To: {currentTransaction.merchantName}</div>
                  <div>UPI ID: {currentTransaction.merchantUPI}</div>
                  <div>Ref: {currentTransaction.transactionRef}</div>
                </div>
              </div>
            </div>
          </div>
        ) : currentTransaction?.status === 'success' ? (
          <div className="py-12 text-center space-y-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-green-600">Payment Successful!</h3>
              <p className="text-muted-foreground">
                ₹{currentTransaction.amount.toLocaleString()} paid to {currentTransaction.merchantName}
              </p>
              <div className="text-sm text-muted-foreground">
                Transaction ID: {currentTransaction.transactionRef}
              </div>
            </div>
          </div>
        ) : currentTransaction?.status === 'failed' ? (
          <div className="py-12 text-center space-y-6">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10 text-red-600" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-red-600">Payment Failed</h3>
              <p className="text-muted-foreground">
                Transaction could not be completed
              </p>
              <Button onClick={() => setCurrentTransaction(null)} className="mt-4">
                Try Again
              </Button>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="manual" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
              <TabsTrigger value="merchants">Popular Merchants</TabsTrigger>
              <TabsTrigger value="qr">QR Code</TabsTrigger>
            </TabsList>

            <TabsContent value="manual" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="amount">Amount (₹)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="text-lg font-medium"
                    />
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {quickAmounts.map((amt) => (
                        <Button
                          key={amt}
                          variant="outline"
                          size="sm"
                          onClick={() => setAmount(amt.toString())}
                          className="text-xs"
                        >
                          ₹{amt}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="upiId">UPI ID</Label>
                    <Input
                      id="upiId"
                      placeholder="user@bank"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="merchantName">Merchant Name</Label>
                    <Input
                      id="merchantName"
                      placeholder="Enter merchant name"
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="note">Note (Optional)</Label>
                    <Input
                      id="note"
                      placeholder="Payment note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium">Choose UPI App</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {UPI_APPS.map((app) => (
                      <Card 
                        key={app.id} 
                        className="cursor-pointer hover:shadow-md transition-all duration-200 card-hover"
                        onClick={() => handlePayment(app)}
                      >
                        <CardContent className="p-4 text-center">
                          <div className="text-2xl mb-2">{app.icon}</div>
                          <div className="font-medium text-sm">{app.name}</div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="merchants" className="space-y-4">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search merchants..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {filteredMerchants.map((merchant) => (
                  <Card 
                    key={merchant.id}
                    className="cursor-pointer hover:shadow-md transition-all duration-200 card-hover"
                    onClick={() => selectMerchant(merchant)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{merchant.logo}</div>
                        <div className="flex-1">
                          <div className="font-medium">{merchant.name}</div>
                          <div className="text-sm text-muted-foreground">{merchant.category}</div>
                          <div className="text-xs text-blue-600">{merchant.upi}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {searchQuery && filteredMerchants.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No merchants found matching "{searchQuery}"
                </div>
              )}

              {filteredMerchants.length > 0 && (merchantName || upiId) && (
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="font-medium">Selected: {merchantName}</div>
                      <div className="text-sm text-muted-foreground">{upiId}</div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMerchantName('');
                        setUpiId('');
                      }}
                    >
                      Clear
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="merchant-amount">Amount (₹)</Label>
                      <Input
                        id="merchant-amount"
                        type="number"
                        placeholder="Enter amount"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="merchant-note">Note (Optional)</Label>
                      <Input
                        id="merchant-note"
                        placeholder="Payment note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4">
                    {UPI_APPS.slice(0, 6).map((app) => (
                      <Button
                        key={app.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handlePayment(app)}
                        className="flex items-center gap-2"
                      >
                        <span>{app.icon}</span>
                        <span className="text-xs">{app.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="qr" className="space-y-4">
              <div className="text-center py-8">
                <QrCode className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">QR Code Scanner</h3>
                <p className="text-muted-foreground mb-4">
                  Scan a UPI QR code to make payment
                </p>
                <Button variant="outline" className="mb-4">
                  Open Camera Scanner
                </Button>
                <div className="text-sm text-muted-foreground">
                  Or upload QR code image from gallery
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedUPIModal;