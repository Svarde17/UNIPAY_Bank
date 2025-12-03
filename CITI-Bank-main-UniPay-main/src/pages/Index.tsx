
import React from 'react';
import EnhancedNavbar from '@/components/common/EnhancedNavbar';
import Hero from '@/components/landing/Hero';
import Features from '@/components/landing/Features';
import Cta from '@/components/landing/Cta';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Users, Award, TrendingUp } from 'lucide-react';

const Index = () => {
  const stats = [
    { label: "Active Users", value: "50+", icon: <Users className="h-6 w-6" /> },
    { label: "Transactions", value: "₹2.5L+", icon: <TrendingUp className="h-6 w-6" /> },
    { label: "Success Rate", value: "99.8%", icon: <Shield className="h-6 w-6" /> },
    { label: "CCIC Hackathon", value: "Winner", icon: <Award className="h-6 w-6" /> }
  ];

  return (
    <div className="min-h-screen bg-white">
      <EnhancedNavbar />
      <div className="pt-20">
      <Hero />
      
      {/* Trust Indicators */}
      <section className="container py-16">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-blue-100 text-blue-800 px-4 py-2">
            🏆 Growing Community
          </Badge>
          <h2 className="text-3xl font-bold mb-4">Digital Banking Made Simple</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Join our community of 50+ users who trust UniPay for secure digital banking
          </p>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="text-center p-6 bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <div className="flex justify-center mb-3 text-blue-600">
                  {stat.icon}
                </div>
                <div className="text-2xl font-semibold text-gray-900 mb-1">{stat.value}</div>
                <div className="text-sm font-medium text-gray-600">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
      
      <Features />
      <Cta />
      
      <footer className="bg-gradient-to-r from-gray-900 to-gray-800 text-white py-12">
        <div className="container">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <div className="h-10 w-10 rounded-md bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">U</span>
                </div>
                <span className="font-bold text-2xl">UNI-PAY</span>
              </div>
              <p className="text-gray-300 mb-4 max-w-md">
                India's most trusted digital payment platform, making financial transactions 
                simple, secure, and accessible for everyone.
              </p>
              <div className="flex space-x-4">
                <Badge className="bg-green-100 text-green-800">RBI Approved</Badge>
                <Badge className="bg-blue-100 text-blue-800">PCI DSS Certified</Badge>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-lg mb-4">Quick Links</h3>
              <div className="space-y-2">
                <a href="/about" className="block text-gray-300 hover:text-white transition-colors">About Us</a>
                <a href="/#features" className="block text-gray-300 hover:text-white transition-colors">Features</a>
                <a href="/login" className="block text-gray-300 hover:text-white transition-colors">Login</a>
                <a href="/register" className="block text-gray-300 hover:text-white transition-colors">Register</a>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-lg mb-4">Support</h3>
              <div className="space-y-2">
                <a href="#" className="block text-gray-300 hover:text-white transition-colors">Help Center</a>
                <a href="#" className="block text-gray-300 hover:text-white transition-colors">Contact Us</a>
                <a href="#" className="block text-gray-300 hover:text-white transition-colors">Privacy Policy</a>
                <a href="#" className="block text-gray-300 hover:text-white transition-colors">Terms of Service</a>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center">
            <div className="text-gray-400 text-sm mb-4 md:mb-0">
              © {new Date().getFullYear()} UNI-PAY. All rights reserved. Made with ❤️ in India
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="text-gray-300 border-gray-600">
                🏆Ultimate Payments
              </Badge>
            </div>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
};

export default Index;
