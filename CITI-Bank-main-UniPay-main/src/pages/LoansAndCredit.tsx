import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/use-toast';
import { 
  CreditCard, 
  TrendingUp, 
  Calculator, 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  DollarSign,
  Home,
  Car,
  GraduationCap,
  Building,
  User,
  Calendar,
  Percent,
  Target
} from 'lucide-react';

const LoansAndCredit = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loans, setLoans] = useState([]);
  const [creditScore, setCreditScore] = useState(750);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const userId = localStorage.getItem('userId') || 'user_default';

  const [loanApplication, setLoanApplication] = useState({
    type: '',
    amount: '',
    tenure: '',
    purpose: '',
    income: '',
    employment: ''
  });

  const loanTypes = [
    { 
      id: 'personal', 
      name: 'Personal Loan', 
      icon: User, 
      rate: '12.5%', 
      maxAmount: '₹10,00,000',
      description: 'Quick approval for personal needs'
    },
    { 
      id: 'home', 
      name: 'Home Loan', 
      icon: Home, 
      rate: '8.5%', 
      maxAmount: '₹2,00,00,000',
      description: 'Lowest rates for your dream home'
    },
    { 
      id: 'car', 
      name: 'Car Loan', 
      icon: Car, 
      rate: '9.5%', 
      maxAmount: '₹50,00,000',
      description: 'Drive your dream car today'
    },
    { 
      id: 'education', 
      name: 'Education Loan', 
      icon: GraduationCap, 
      rate: '10.5%', 
      maxAmount: '₹1,50,00,000',
      description: 'Invest in your future'
    },
    { 
      id: 'business', 
      name: 'Business Loan', 
      icon: Building, 
      rate: '14.0%', 
      maxAmount: '₹5,00,00,000',
      description: 'Grow your business'
    }
  ];

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/loans/user/${userId}`);
      const result = await response.json();
      
      if (result.success) {
        setLoans(result.loans);
      }
    } catch (error) {
      console.error('Error fetching loans:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateEMI = (principal, rate, tenure) => {
    const monthlyRate = rate / (12 * 100);
    const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / 
                (Math.pow(1 + monthlyRate, tenure) - 1);
    return Math.round(emi);
  };

  const handleLoanApplication = async () => {
    if (!loanApplication.type || !loanApplication.amount || !loanApplication.tenure) {
      toast({
        title: "Incomplete Application",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/loans/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          ...loanApplication,
          amount: parseFloat(loanApplication.amount),
          tenure: parseInt(loanApplication.tenure)
        })
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Application Submitted!",
          description: result.message,
          variant: "default"
        });
        
        setIsApplyModalOpen(false);
        setLoanApplication({
          type: '',
          amount: '',
          tenure: '',
          purpose: '',
          income: '',
          employment: ''
        });
        fetchLoans();
      } else {
        throw new Error(result.error || 'Application failed');
      }
    } catch (error) {
      toast({
        title: "Application Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'active': return 'bg-blue-100 text-blue-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'applied': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCreditScoreColor = (score) => {
    if (score >= 750) return 'text-green-600';
    if (score >= 650) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCreditScoreStatus = (score) => {
    if (score >= 750) return 'Excellent';
    if (score >= 700) return 'Good';
    if (score >= 650) return 'Fair';
    return 'Poor';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Loans & Credit</h1>
            <p className="text-gray-600 mt-1">Manage your loans and credit facilities</p>
          </div>
          <Button 
            onClick={() => setIsApplyModalOpen(true)}
            className="flex items-center gap-2"
          >
            <FileText className="h-4 w-4" />
            Apply for Loan
          </Button>
        </div>

        {/* Credit Score Card */}
        <Card className="bg-gradient-to-r from-purple-600 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-2">Your Credit Score</h3>
                <div className="flex items-center gap-4">
                  <div className="text-4xl font-bold">{creditScore}</div>
                  <div>
                    <div className="text-sm opacity-90">Status: {getCreditScoreStatus(creditScore)}</div>
                    <div className="text-sm opacity-90">Last updated: Today</div>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="w-24 h-24 relative">
                  <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="rgba(255,255,255,0.3)"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="white"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${(creditScore / 850) * 251.2} 251.2`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <TrendingUp className="h-8 w-8" />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <CheckCircle className="h-4 w-4" />
                <span>Eligible for premium rates</span>
              </div>
              <div className="flex items-center gap-1">
                <Target className="h-4 w-4" />
                <span>Pre-approved offers available</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="active-loans">Active Loans</TabsTrigger>
            <TabsTrigger value="loan-types">Loan Types</TabsTrigger>
            <TabsTrigger value="calculator">EMI Calculator</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Total Loan Amount</p>
                      <p className="text-2xl font-bold">
                        ₹{loans.reduce((sum, loan) => sum + (loan.amount || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Monthly EMI</p>
                      <p className="text-2xl font-bold">
                        ₹{loans.reduce((sum, loan) => sum + (loan.monthlyEmi || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Active Loans</p>
                      <p className="text-2xl font-bold">
                        {loans.filter(loan => loan.status === 'active').length}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <FileText className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Applications */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Applications</CardTitle>
              </CardHeader>
              <CardContent>
                {loans.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No loan applications</h3>
                    <p className="text-gray-500 mb-4">Apply for your first loan to get started</p>
                    <Button onClick={() => setIsApplyModalOpen(true)}>
                      Apply Now
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {loans.slice(0, 5).map((loan) => (
                      <div key={loan.loanId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            {loanTypes.find(type => type.id === loan.type)?.icon && 
                              React.createElement(loanTypes.find(type => type.id === loan.type).icon, {
                                className: "h-6 w-6 text-blue-600"
                              })
                            }
                          </div>
                          <div>
                            <div className="font-semibold capitalize">{loan.type} Loan</div>
                            <div className="text-sm text-gray-500">
                              Applied: {new Date(loan.appliedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">₹{loan.amount?.toLocaleString()}</div>
                          <Badge className={getStatusColor(loan.status)}>
                            {loan.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Active Loans Tab */}
          <TabsContent value="active-loans" className="space-y-6">
            <div className="grid gap-6">
              {loans.filter(loan => loan.status === 'active').map((loan) => (
                <Card key={loan.loanId}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          {loanTypes.find(type => type.id === loan.type)?.icon && 
                            React.createElement(loanTypes.find(type => type.id === loan.type).icon, {
                              className: "h-6 w-6 text-blue-600"
                            })
                          }
                        </div>
                        <div>
                          <h3 className="font-bold text-lg capitalize">{loan.type} Loan</h3>
                          <p className="text-gray-500">Loan ID: {loan.loanId}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(loan.status)}>
                        {loan.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-gray-600 text-sm">Loan Amount</p>
                        <p className="font-bold">₹{loan.amount?.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-sm">Interest Rate</p>
                        <p className="font-bold">{loan.interestRate}%</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-sm">Monthly EMI</p>
                        <p className="font-bold">₹{loan.monthlyEmi?.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-sm">Tenure</p>
                        <p className="font-bold">{loan.tenure} months</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Repayment Progress</span>
                        <span>12 of {loan.tenure} months</span>
                      </div>
                      <Progress value={(12 / loan.tenure) * 100} className="h-2" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Loan Types Tab */}
          <TabsContent value="loan-types" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {loanTypes.map((loanType) => {
                const IconComponent = loanType.icon;
                return (
                  <Card key={loanType.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <IconComponent className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-bold">{loanType.name}</h3>
                          <p className="text-sm text-gray-500">{loanType.description}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Interest Rate</span>
                          <span className="font-semibold text-green-600">{loanType.rate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Max Amount</span>
                          <span className="font-semibold">{loanType.maxAmount}</span>
                        </div>
                      </div>

                      <Button 
                        className="w-full mt-4"
                        onClick={() => {
                          setLoanApplication(prev => ({ ...prev, type: loanType.id }));
                          setIsApplyModalOpen(true);
                        }}
                      >
                        Apply Now
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* EMI Calculator Tab */}
          <TabsContent value="calculator" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-blue-600" />
                  EMI Calculator
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div>
                      <Label>Loan Amount (₹)</Label>
                      <Input 
                        type="number" 
                        placeholder="100000"
                        value={loanApplication.amount}
                        onChange={(e) => setLoanApplication(prev => ({ ...prev, amount: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>Interest Rate (%)</Label>
                      <Input type="number" placeholder="12.5" step="0.1" />
                    </div>
                    <div>
                      <Label>Tenure (Months)</Label>
                      <Input 
                        type="number" 
                        placeholder="24"
                        value={loanApplication.tenure}
                        onChange={(e) => setLoanApplication(prev => ({ ...prev, tenure: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="bg-blue-50 p-6 rounded-lg">
                    <h3 className="font-bold text-lg mb-4">EMI Breakdown</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span>Monthly EMI</span>
                        <span className="font-bold text-2xl text-blue-600">
                          ₹{loanApplication.amount && loanApplication.tenure ? 
                            calculateEMI(parseFloat(loanApplication.amount), 12.5, parseInt(loanApplication.tenure)).toLocaleString() 
                            : '0'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Interest</span>
                        <span className="font-semibold">
                          ₹{loanApplication.amount && loanApplication.tenure ? 
                            ((calculateEMI(parseFloat(loanApplication.amount), 12.5, parseInt(loanApplication.tenure)) * parseInt(loanApplication.tenure)) - parseFloat(loanApplication.amount)).toLocaleString()
                            : '0'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Amount</span>
                        <span className="font-semibold">
                          ₹{loanApplication.amount && loanApplication.tenure ? 
                            (calculateEMI(parseFloat(loanApplication.amount), 12.5, parseInt(loanApplication.tenure)) * parseInt(loanApplication.tenure)).toLocaleString()
                            : '0'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Loan Application Modal */}
        <Dialog open={isApplyModalOpen} onOpenChange={setIsApplyModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Apply for Loan</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Loan Type</Label>
                  <Select value={loanApplication.type} onValueChange={(value) => 
                    setLoanApplication(prev => ({ ...prev, type: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select loan type" />
                    </SelectTrigger>
                    <SelectContent>
                      {loanTypes.map(type => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Loan Amount (₹)</Label>
                  <Input
                    type="number"
                    placeholder="100000"
                    value={loanApplication.amount}
                    onChange={(e) => setLoanApplication(prev => ({ ...prev, amount: e.target.value }))}
                  />
                </div>

                <div>
                  <Label>Tenure (Months)</Label>
                  <Input
                    type="number"
                    placeholder="24"
                    value={loanApplication.tenure}
                    onChange={(e) => setLoanApplication(prev => ({ ...prev, tenure: e.target.value }))}
                  />
                </div>

                <div>
                  <Label>Monthly Income (₹)</Label>
                  <Input
                    type="number"
                    placeholder="50000"
                    value={loanApplication.income}
                    onChange={(e) => setLoanApplication(prev => ({ ...prev, income: e.target.value }))}
                  />
                </div>

                <div>
                  <Label>Employment Type</Label>
                  <Select value={loanApplication.employment} onValueChange={(value) => 
                    setLoanApplication(prev => ({ ...prev, employment: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select employment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="salaried">Salaried</SelectItem>
                      <SelectItem value="self-employed">Self Employed</SelectItem>
                      <SelectItem value="business">Business Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Purpose</Label>
                  <Input
                    placeholder="Loan purpose"
                    value={loanApplication.purpose}
                    onChange={(e) => setLoanApplication(prev => ({ ...prev, purpose: e.target.value }))}
                  />
                </div>
              </div>

              {loanApplication.amount && loanApplication.tenure && (
                <Card className="bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center">
                      <span>Estimated Monthly EMI</span>
                      <span className="text-2xl font-bold text-blue-600">
                        ₹{calculateEMI(parseFloat(loanApplication.amount), 12.5, parseInt(loanApplication.tenure)).toLocaleString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-4">
                <Button variant="outline" onClick={() => setIsApplyModalOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleLoanApplication} className="flex-1">
                  Submit Application
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default LoansAndCredit;