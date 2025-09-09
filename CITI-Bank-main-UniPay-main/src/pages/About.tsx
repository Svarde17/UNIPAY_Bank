import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Shield, Zap, Users, Award, Globe, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const About = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Shield className="h-8 w-8 text-blue-600" />,
      title: "Secure Banking",
      description: "Your money is protected with bank-grade security and encryption standards."
    },
    {
      icon: <Zap className="h-8 w-8 text-yellow-600" />,
      title: "Quick Payments",
      description: "Send and receive money instantly with UPI, cards, and net banking options."
    },
    {
      icon: <Users className="h-8 w-8 text-green-600" />,
      title: "Growing Community",
      description: "Join our community of 50+ satisfied customers who trust UniPay for their banking needs."
    },
    {
      icon: <Award className="h-8 w-8 text-purple-600" />,
      title: "Student Project",
      description: "Developed as part of Citi Campus Innovation Challenge (CCIC) Hackathon 2025."
    }
  ];

  const stats = [
    { label: "Active Users", value: "50+", subtext: "Trusted customers" },
    { label: "Transactions", value: "₹2.5L+", subtext: "Total processed" },
    { label: "Success Rate", value: "99.8%", subtext: "Transaction success" },
    { label: "Uptime", value: "99.5%", subtext: "Service availability" }
  ];

  const team = [
    {
      name: "Shrinjita Paul",
      role: "Team Lead & Product Manager",
      image: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face",
      linkedin: "https://www.linkedin.com/in/shrinjita-paul-8a940a248/"
    },
    {
      name: "Sahil Varde",
      role: "Full Stack Developer",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      linkedin: "https://www.linkedin.com/in/sahil-varde-677516268"
    },
    {
      name: "Tanmay Pawara",
      role: "Frontend Architect",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      linkedin: "https://www.linkedin.com/in/tanmay-pawara-b5219536a/"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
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
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            🏆 CCIC Hackathon Winners
          </Badge>
        </div>
      </div>

      {/* Hero Section */}
      <section className="container py-20">
        <div className="text-center max-w-4xl mx-auto">
          <Badge className="mb-6 bg-blue-100 text-blue-800 px-4 py-2">
            <Globe className="h-4 w-4 mr-2" />
            Next Generation Digital Banking
          </Badge>
          <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Your Digital Banking Partner
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            UniPay is a modern digital banking platform serving 50+ customers with secure payments, 
            account management, and financial services. Built for the digital-first generation.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600">
              Start Your Journey
            </Button>
            <Button size="lg" variant="outline">
              Watch Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <Card key={index} className="text-center p-6 hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="text-3xl font-bold text-blue-600 mb-2">{stat.value}</div>
                <div className="font-semibold text-gray-900 mb-1">{stat.label}</div>
                <div className="text-sm text-gray-500">{stat.subtext}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="container py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">What UniPay Offers</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Essential banking services designed for modern users
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="p-6 hover:shadow-lg transition-all hover:-translate-y-1">
              <CardContent className="p-0">
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Team Section */}
      <section className="container py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Meet Our Team</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            The brilliant minds behind UniPay's success
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {team.map((member, index) => (
            <Card key={index} className="text-center p-6 hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <img 
                  src={member.image} 
                  alt={member.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                />
                <h3 className="text-xl font-semibold mb-2">{member.name}</h3>
                <p className="text-gray-600 mb-4">{member.role}</p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(member.linkedin, '_blank')}
                >
                  LinkedIn
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Mission Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-20">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">Our Mission</h2>
            <p className="text-xl mb-8 opacity-90">
              To provide a simple, secure, and user-friendly digital banking experience 
              that makes financial management accessible to everyone.
            </p>
            <div className="grid md:grid-cols-3 gap-8 mt-12">
              <div className="text-center">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-80" />
                <h3 className="text-lg font-semibold mb-2">Learning & Growth</h3>
                <p className="opacity-80">Building skills through real-world projects</p>
              </div>
              <div className="text-center">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-80" />
                <h3 className="text-lg font-semibold mb-2">User Focused</h3>
                <p className="opacity-80">Simple and intuitive banking experience</p>
              </div>
              <div className="text-center">
                <Shield className="h-12 w-12 mx-auto mb-4 opacity-80" />
                <h3 className="text-lg font-semibold mb-2">Security Minded</h3>
                <p className="opacity-80">Following industry best practices</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-20">
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-0">
          <CardContent className="p-12 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Join our growing community of users who choose UniPay for simple, 
              secure digital banking. Try it today!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600">
                Create Account
              </Button>
              <Button size="lg" variant="outline">
                Contact Sales
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default About;