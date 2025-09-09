import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Plus, Eye, EyeOff } from 'lucide-react';
import { useBankAccount } from '@/hooks/useBankAccount';
import { useToast } from '@/hooks/use-toast';

const CardManagement: React.FC = () => {
  const { account, applyForDebitCard, applyForCreditCard } = useBankAccount();
  const [showDebitDetails, setShowDebitDetails] = useState(false);
  const [showCreditDetails, setShowCreditDetails] = useState(false);
  const { toast } = useToast();

  const handleApplyDebitCard = async () => {
    try {
      await applyForDebitCard();
      toast({
        title: "Debit Card Applied!",
        description: "Your debit card has been issued instantly",
      });
    } catch (error) {
      toast({
        title: "Application Failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleApplyCreditCard = async () => {
    try {
      await applyForCreditCard();
      toast({
        title: "Credit Card Applied!",
        description: "Your credit card has been approved with ₹50,000 limit",
      });
    } catch (error) {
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
      
      <div className="grid md:grid-cols-2 gap-6">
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
                    <Badge className="bg-white/20 text-white">Active</Badge>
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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDebitDetails(!showDebitDetails)}
                >
                  {showDebitDetails ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showDebitDetails ? 'Hide' : 'Show'} Details
                </Button>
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

        {/* Credit Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-purple-600" />
              Credit Card
            </CardTitle>
          </CardHeader>
          <CardContent>
            {account.hasCreditCard ? (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-sm opacity-80">UNIPAY CREDIT</span>
                    <Badge className="bg-white/20 text-white">Active</Badge>
                  </div>
                  <div className="font-mono text-lg mb-2">
                    {showCreditDetails ? account.creditCard?.number : maskCardNumber(account.creditCard?.number || '')}
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-xs opacity-80">VALID THRU</div>
                      <div className="font-mono">{account.creditCard?.expiryDate}</div>
                    </div>
                    <div>
                      <div className="text-xs opacity-80">CVV</div>
                      <div className="font-mono">{showCreditDetails ? account.creditCard?.cvv : '***'}</div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Available Limit:</span>
                  <span className="font-medium">₹{((account.creditCard?.limit || 0) - (account.creditCard?.used || 0)).toLocaleString()}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreditDetails(!showCreditDetails)}
                >
                  {showCreditDetails ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showCreditDetails ? 'Hide' : 'Show'} Details
                </Button>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <CreditCard className="h-8 w-8 text-gray-400" />
                </div>
                <div>
                  <h3 className="font-medium">No Credit Card</h3>
                  <p className="text-sm text-gray-600">Apply for credit card with ₹50,000 limit</p>
                </div>
                <Button onClick={handleApplyCreditCard} className="w-full">
                  <Plus size={16} className="mr-2" />
                  Apply for Credit Card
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