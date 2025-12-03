import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { 
  Zap, 
  Smartphone, 
  Tv, 
  Car, 
  Home, 
  Plane, 
  Shield, 
  GraduationCap,
  ShoppingCart,
  Gift,
  Ticket,
  MapPin,
  Clock,
  CheckCircle,
  CreditCard,
  Wallet,
  Building,
  Droplets,
  Flame,
  Wifi,
  Phone
} from 'lucide-react';

const Services = () => {
  const [activeTab, setActiveTab] = useState('bills');
  const [selectedService, setSelectedService] = useState(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    provider: '',
    accountNumber: '',
    amount: '',
    mobile: '',
    operator: '',
    plan: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const userId = localStorage.getItem('userId') || 'user_default';

  const billServices = [
    { 
      id: 'electricity', 
      name: 'Electricity', 
      icon: Zap, 
      color: 'bg-yellow-100 text-yellow-600',
      providers: ['MSEB', 'TATA Power', 'Adani Power', 'BSES']
    },
    { 
      id: 'gas', 
      name: 'Gas', 
      icon: Flame, 
      color: 'bg-orange-100 text-orange-600',
      providers: ['Indane', 'HP Gas', 'Bharat Gas']
    },
    { 
      id: 'water', 
      name: 'Water', 
      icon: Droplets, 
      color: 'bg-blue-100 text-blue-600',
      providers: ['Municipal Corporation', 'Water Board']
    },
    { 
      id: 'broadband', 
      name: 'Broadband', 
      icon: Wifi, 
      color: 'bg-purple-100 text-purple-600',
      providers: ['Jio Fiber', 'Airtel Xstream', 'BSNL', 'Hathway']
    },
    { 
      id: 'dth', 
      name: 'DTH/Cable', 
      icon: Tv, 
      color: 'bg-green-100 text-green-600',
      providers: ['Tata Sky', 'Dish TV', 'Airtel Digital TV', 'Sun Direct']
    },
    { 
      id: 'insurance', 
      name: 'Insurance', 
      icon: Shield, 
      color: 'bg-red-100 text-red-600',
      providers: ['LIC', 'HDFC Life', 'ICICI Prudential', 'SBI Life']
    }
  ];

  const rechargeServices = [
    { 
      id: 'mobile', 
      name: 'Mobile Recharge', 
      icon: Smartphone, 
      color: 'bg-blue-100 text-blue-600',
      operators: ['Jio', 'Airtel', 'Vi', 'BSNL']
    },
    { 
      id: 'dth-recharge', 
      name: 'DTH Recharge', 
      icon: Tv, 
      color: 'bg-green-100 text-green-600',
      operators: ['Tata Sky', 'Dish TV', 'Airtel Digital TV', 'Sun Direct']
    }
  ];

  const otherServices = [
    { 
      id: 'travel', 
      name: 'Travel Booking', 
      icon: Plane, 
      color: 'bg-sky-100 text-sky-600',
      description: 'Book flights, hotels, and buses'
    },
    { 
      id: 'shopping', 
      name: 'Shopping', 
      icon: ShoppingCart, 
      color: 'bg-pink-100 text-pink-600',
      description: 'Online shopping with cashback'
    },
    { 
      id: 'entertainment', 
      name: 'Entertainment', 
      icon: Ticket, 
      color: 'bg-purple-100 text-purple-600',
      description: 'Movie tickets, events, and shows'
    },
    { 
      id: 'food', 
      name: 'Food Delivery', 
      icon: Gift, 
      color: 'bg-orange-100 text-orange-600',
      description: 'Order food from restaurants'
    }
  ];

  const handleServiceSelect = (service, type) => {
    setSelectedService({ ...service, type });
    setServiceForm({
      provider: '',
      accountNumber: '',
      amount: '',
      mobile: '',
      operator: '',
      plan: ''
    });
    setIsServiceModalOpen(true);
  };

  const handleServicePayment = async () => {
    if (!serviceForm.provider && !serviceForm.operator) {
      toast({
        title: "Select Provider",
        description: "Please select a service provider",
        variant: "destructive"
      });
      return;
    }

    if (selectedService.type === 'bill' && (!serviceForm.accountNumber || !serviceForm.amount)) {
      toast({
        title: "Missing Information",
        description: "Please fill account number and amount",
        variant: "destructive"
      });
      return;
    }

    if (selectedService.type === 'recharge' && (!serviceForm.mobile || !serviceForm.amount)) {
      toast({
        title: "Missing Information",
        description: "Please fill mobile number and amount",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      let endpoint = '';
      let payload = {};

      if (selectedService.type === 'bill') {
        endpoint = 'http://localhost:5000/api/bills/pay';
        payload = {
          userId,
          type: selectedService.id,
          provider: serviceForm.provider,
          accountNumber: serviceForm.accountNumber,
          amount: parseFloat(serviceForm.amount)
        };
      } else if (selectedService.type === 'recharge') {
        endpoint = 'http://localhost:5000/api/recharge/mobile';
        payload = {
          userId,
          mobile: serviceForm.mobile,
          operator: serviceForm.operator,
          amount: parseFloat(serviceForm.amount),
          plan: serviceForm.plan
        };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Payment Successful!",
          description: result.message || `${selectedService.name} payment completed`,
          variant: "default"
        });
        
        setIsServiceModalOpen(false);
        setServiceForm({
          provider: '',
          accountNumber: '',
          amount: '',
          mobile: '',
          operator: '',
          plan: ''
        });
      } else {
        throw new Error(result.error || 'Payment failed');
      }
    } catch (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getQuickAmounts = (serviceType) => {
    if (serviceType === 'mobile') return [99, 199, 399, 599, 999];
    if (serviceType === 'electricity') return [500, 1000, 2000, 3000, 5000];
    if (serviceType === 'dth') return [200, 300, 500, 800, 1200];
    return [100, 500, 1000, 2000, 5000];
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Services</h1>
          <p className="text-gray-600 mt-1">Pay bills, recharge, and access various services</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="bills">Bill Payments</TabsTrigger>
            <TabsTrigger value="recharge">Recharges</TabsTrigger>
            <TabsTrigger value="other">Other Services</TabsTrigger>
          </TabsList>

          {/* Bill Payments Tab */}
          <TabsContent value="bills" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {billServices.map((service) => {
                const IconComponent = service.icon;
                return (
                  <Card 
                    key={service.id} 
                    className="cursor-pointer hover:shadow-lg transition-all hover:scale-105"
                    onClick={() => handleServiceSelect(service, 'bill')}
                  >
                    <CardContent className="p-6 text-center">
                      <div className={`w-16 h-16 ${service.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                        <IconComponent className="h-8 w-8" />
                      </div>
                      <h3 className="font-semibold text-sm">{service.name}</h3>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Recent Bills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                  Recent Bill Payments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { service: 'Electricity', provider: 'MSEB', amount: 2500, date: '2 days ago', status: 'Paid' },
                    { service: 'Gas', provider: 'Indane', amount: 850, date: '1 week ago', status: 'Paid' },
                    { service: 'Broadband', provider: 'Jio Fiber', amount: 699, date: '2 weeks ago', status: 'Paid' }
                  ].map((bill, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <Zap className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-semibold">{bill.service} - {bill.provider}</div>
                          <div className="text-sm text-gray-500">{bill.date}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">₹{bill.amount.toLocaleString()}</div>
                        <Badge variant="default" className="text-xs">
                          {bill.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Recharges Tab */}
          <TabsContent value="recharge" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {rechargeServices.map((service) => {
                const IconComponent = service.icon;
                return (
                  <Card 
                    key={service.id} 
                    className="cursor-pointer hover:shadow-lg transition-all hover:scale-105"
                    onClick={() => handleServiceSelect(service, 'recharge')}
                  >
                    <CardContent className="p-6 text-center">
                      <div className={`w-16 h-16 ${service.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                        <IconComponent className="h-8 w-8" />
                      </div>
                      <h3 className="font-semibold">{service.name}</h3>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Popular Plans */}
            <Card>
              <CardHeader>
                <CardTitle>Popular Mobile Plans</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { operator: 'Jio', amount: 199, validity: '28 days', data: '2GB/day', description: 'Unlimited calls + SMS' },
                    { operator: 'Airtel', amount: 399, validity: '56 days', data: '2.5GB/day', description: 'Unlimited calls + SMS + Disney+ Hotstar' },
                    { operator: 'Vi', amount: 599, validity: '84 days', data: '1.5GB/day', description: 'Unlimited calls + SMS + Vi Movies & TV' }
                  ].map((plan, index) => (
                    <Card key={index} className="border-2 hover:border-blue-500 cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="font-bold text-lg">₹{plan.amount}</div>
                          <Badge variant="secondary">{plan.operator}</Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span>Validity:</span>
                            <span className="font-medium">{plan.validity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Data:</span>
                            <span className="font-medium">{plan.data}</span>
                          </div>
                          <div className="text-gray-600 text-xs mt-2">{plan.description}</div>
                        </div>
                        <Button size="sm" className="w-full mt-3">
                          Recharge Now
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Other Services Tab */}
          <TabsContent value="other" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {otherServices.map((service) => {
                const IconComponent = service.icon;
                return (
                  <Card 
                    key={service.id} 
                    className="cursor-pointer hover:shadow-lg transition-all hover:scale-105"
                  >
                    <CardContent className="p-6 text-center">
                      <div className={`w-16 h-16 ${service.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                        <IconComponent className="h-8 w-8" />
                      </div>
                      <h3 className="font-semibold mb-2">{service.name}</h3>
                      <p className="text-xs text-gray-600">{service.description}</p>
                      <Badge variant="secondary" className="mt-2">
                        Coming Soon
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Featured Services */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                      <Plane className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">Travel Booking</h3>
                      <p className="text-blue-100 text-sm mb-3">Book flights, hotels, and buses with exclusive discounts</p>
                      <Button variant="secondary" size="sm">
                        Explore Deals
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-600 to-teal-600 text-white">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                      <ShoppingCart className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">Shopping Rewards</h3>
                      <p className="text-green-100 text-sm mb-3">Earn cashback on every purchase from partner stores</p>
                      <Button variant="secondary" size="sm">
                        Shop Now
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Service Payment Modal */}
        <Dialog open={isServiceModalOpen} onOpenChange={setIsServiceModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selectedService?.icon && React.createElement(selectedService.icon, {
                  className: "h-5 w-5 text-blue-600"
                })}
                {selectedService?.name}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {selectedService?.type === 'bill' && (
                <>
                  <div>
                    <Label>Service Provider</Label>
                    <Select value={serviceForm.provider} onValueChange={(value) => 
                      setServiceForm(prev => ({ ...prev, provider: value }))
                    }>
                      <SelectTrigger>
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedService?.providers?.map(provider => (
                          <SelectItem key={provider} value={provider}>
                            {provider}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Account Number</Label>
                    <Input
                      placeholder="Enter account number"
                      value={serviceForm.accountNumber}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, accountNumber: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label>Amount (₹)</Label>
                    <Input
                      type="number"
                      placeholder="Enter amount"
                      value={serviceForm.amount}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {getQuickAmounts(selectedService?.id).map(amount => (
                      <Button
                        key={amount}
                        variant="outline"
                        size="sm"
                        onClick={() => setServiceForm(prev => ({ ...prev, amount: amount.toString() }))}
                        className="text-xs"
                      >
                        ₹{amount}
                      </Button>
                    ))}
                  </div>
                </>
              )}

              {selectedService?.type === 'recharge' && (
                <>
                  <div>
                    <Label>Mobile Number</Label>
                    <Input
                      placeholder="Enter mobile number"
                      value={serviceForm.mobile}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, mobile: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label>Operator</Label>
                    <Select value={serviceForm.operator} onValueChange={(value) => 
                      setServiceForm(prev => ({ ...prev, operator: value }))
                    }>
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedService?.operators?.map(operator => (
                          <SelectItem key={operator} value={operator}>
                            {operator}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Amount (₹)</Label>
                    <Input
                      type="number"
                      placeholder="Enter amount"
                      value={serviceForm.amount}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {getQuickAmounts('mobile').map(amount => (
                      <Button
                        key={amount}
                        variant="outline"
                        size="sm"
                        onClick={() => setServiceForm(prev => ({ ...prev, amount: amount.toString() }))}
                        className="text-xs"
                      >
                        ₹{amount}
                      </Button>
                    ))}
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setIsServiceModalOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleServicePayment}
                  disabled={isProcessing}
                  className="flex-1"
                >
                  {isProcessing ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Pay ₹${serviceForm.amount || '0'}`
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default Services;