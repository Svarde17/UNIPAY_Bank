



import React from 'react';
import FeatureCard from './FeatureCard';
import { MessageSquare, CreditCard, ShoppingBag, PieChart , ShieldCheck } from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: <CreditCard size={24} />,
      title: 'Multiple Payment Options',
      description: 'UPI, Net Banking, Credit/Debit Cards, and E-wallets - all in one platform for convenient transactions.',
      className: 'animate-pulse-glow'
    },
    {
      icon: <PieChart size={24} />,
      title: 'Transaction Analytics',
      description: 'Track your spending patterns with detailed charts and insights to manage your finances better.',
      className: 'animate-pulse-glow'
    },
    {
      icon: <ShoppingBag size={24} />,
      title: 'Account Management',
      description: 'Manage your bank accounts, apply for cards, and view transaction history all in one place.',
      className: 'animate-pulse-glow'
    },
    {
      icon: <ShieldCheck size={24} />,
      title: 'Secure Banking',
      description: 'Bank-grade security with encryption, OTP verification, and secure authentication systems.',
      className: 'animate-pulse-glow'
    },
  ];

  return (
    <section id="features" className="container py-20">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <h2 className="text-3xl font-bold mb-4">Essential Banking Features</h2>
        <p className="text-gray-600">
          UniPay provides all the essential banking services you need in one secure,
          easy-to-use digital platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((feature, index) => (
          <FeatureCard
            key={index}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
            className={feature.className}
          />
        ))}
      </div>
    </section>
  );
};

export default Features;
