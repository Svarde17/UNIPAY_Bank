import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, CreditCard, PieChart, ShoppingBag, ShieldCheck, Smartphone, Building2, Zap, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Features = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <CreditCard className="h-8 w-8 text-blue-600" />,
      title: 'Multiple Payment Options',
      description: 'UPI, Net Banking, Credit/Debit Cards, and E-wallets - all in one platform for convenient transactions.',
      category: 'Payments'
    },
    {
      icon: <PieChart className="h-8 w-8 text-green-600" />,
      title: 'Transaction Analytics',
      description: 'Track your spending patterns with detailed charts and insights to manage your finances better.',
      category: 'Analytics'
    },
    {
      icon: <ShoppingBag className="h-8 w-8 text-purple-600" />,
      title: 'Account Management',
      description: 'Manage your bank accounts, apply for cards, and view transaction history all in one place.',
      category: 'Management'
    },
    {
      icon: <ShieldCheck className="h-8 w-8 text-red-600" />,
      title: 'Secure Banking',
      description: 'Bank-grade security with encryption, OTP verification, and secure authentication systems.',
      category: 'Security'
    },
    {
      icon: <Smartphone className="h-8 w-8 text-indigo-600" />,
      title: 'UPI Payments',
      description: 'Instant money transfers using UPI with support for all major UPI apps like GPay, PhonePe, and Paytm.',
      category: 'Payments'
    },
    {
      icon: <Building2 className="h-8 w-8 text-orange-600" />,
      title: 'Net Banking Integration',
      description: 'Direct integration with major banks for seamless fund transfers and account management.',
      category: 'Banking'
    },
    {
      icon: <Zap className="h-8 w-8 text-yellow-600" />,
      title: 'Instant Transactions',
      description: 'Real-time payment processing with immediate confirmation and transaction updates.',
      category: 'Performance'
    },
    {
      icon: <Users className="h-8 w-8 text-teal-600" />,
      title: 'User-Friendly Interface',
      description: 'Simple and intuitive design that makes banking accessible for users of all technical levels.',
      category: 'Experience'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft size={20} />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 rounded-md bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold">U</span>
              </div>
              <span className="font-bold text-xl">UNI-PAY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="container py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Essential Banking Features
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            UniPay provides all the essential banking services you need in one secure, 
            easy-to-use digital platform designed for modern users.
          </p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow duration-200 bg-white">
              <CardContent className="p-6">
                <div className="mb-4">{feature.icon}</div>
                <div className="mb-2">
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {feature.category}
                  </span>
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Join our growing community of 50+ users who trust UniPay for their digital banking needs.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" onClick={() => navigate('/register')}>
              Create Account
            </Button>
            <Button size="lg" variant="outline" className="bg-transparent text-white border-white hover:bg-white/10" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Features;