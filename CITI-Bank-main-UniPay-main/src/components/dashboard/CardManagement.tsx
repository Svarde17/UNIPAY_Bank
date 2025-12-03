import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Plus, Eye, EyeOff } from 'lucide-react';
import { useBankAccount } from '@/hooks/useBankAccount';
import { toast } from '@/components/ui/use-toast';

const CardManagement: React.FC = () => {
  const { account, applyForDebitCard, toggleDebitCardStatus } = useBankAccount();
  const [showDebitDetails, setShowDebitDetails] = useState(false);
  // Remove the hook declaration since we're importing toast directly

  const handleApplyDebitCard = async () => {
    try {
      await applyForDebitCard();
      toast({
        title: "Debit Card Applied!",
        description: "Your debit card has been issued instantly",
      });
    } catch (error) {
      console.error('Debit card application error:', error);
      toast({
        title: "Application Failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };



  const maskCardNumber = (number: string) => {
    return `**** **** **** ${number.slice(-4)}`;
  };

  if (!account) return null;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Card Management</h2>
      
      <div className="max-w-md mx-auto">
        {/* Debit Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-blue-600" />
              Debit Card
            </CardTitle>
          </CardHeader>
          <CardContent>
            {account.hasDebitCard ? (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-sm opacity-80">UNIPAY DEBIT</span>
                    <Badge className={`${account.debitCard?.status === 'active' ? 'bg-green-500' : 'bg-red-500'} text-white`}>
                      {account.debitCard?.status === 'active' ? 'Active' : 'Blocked'}
                    </Badge>
                  </div>
                  <div className="font-mono text-lg mb-2">
                    {showDebitDetails ? account.debitCard?.number : maskCardNumber(account.debitCard?.number || '')}
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-xs opacity-80">VALID THRU</div>
                      <div className="font-mono">{account.debitCard?.expiryDate}</div>
                    </div>
                    <div>
                      <div className="text-xs opacity-80">CVV</div>
                      <div className="font-mono">{showDebitDetails ? account.debitCard?.cvv : '***'}</div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDebitDetails(!showDebitDetails)}
                  >
                    {showDebitDetails ? <EyeOff size={16} /> : <Eye size={16} />}
                    {showDebitDetails ? 'Hide' : 'Show'} Details
                  </Button>
                  <Button
                    variant={account.debitCard?.status === 'active' ? 'destructive' : 'default'}
                    size="sm"
                    onClick={toggleDebitCardStatus}
                  >
                    {account.debitCard?.status === 'active' ? 'Block Card' : 'Activate Card'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <CreditCard className="h-8 w-8 text-gray-400" />
                </div>
                <div>
                  <h3 className="font-medium">No Debit Card</h3>
                  <p className="text-sm text-gray-600">Apply for instant debit card</p>
                </div>
                <Button onClick={handleApplyDebitCard} className="w-full">
                  <Plus size={16} className="mr-2" />
                  Apply for Debit Card
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CardManagement;