


import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Zap, Users } from 'lucide-react';
import Prism from '@/components/ui/Prism';

const Hero = () => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10" />
      <div className="container mx-auto px-4 py-20 md:py-32">
        <div className="flex flex-col md:flex-row items-center gap-12 lg:gap-20">
          <div className="flex-1 space-y-8 animate-fade-in-up">
            <div className="flex flex-wrap gap-3">
              <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 text-sm font-medium">
                🏆Ultimate Payments
              </Badge>
              <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50 px-4 py-2">
                <Shield className="w-3 h-3 mr-1" />
                Bank-Grade Security
              </Badge>
            </div>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-tight">
              Next-Gen <br />
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">
                Digital Banking
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
              Experience the future of banking with UniPay's unified platform. Secure payments, 
              intelligent analytics, and seamless transactions - all in one place.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button size="lg" className="h-14 px-8 text-base font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl" asChild>
                <Link to="/register" className="flex items-center gap-2">
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-14 px-8 text-base font-semibold border-2 hover:bg-slate-50 transition-all duration-300" asChild>
                <Link to="/#features" className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Explore Features
                </Link>
              </Button>
            </div>
            
            <div className="flex items-center gap-6 pt-6">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div 
                      key={i} 
                      className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 border-3 border-white flex items-center justify-center text-white text-sm font-bold shadow-lg"
                    >
                      {i === 1 ? '👤' : i === 2 ? '💼' : i === 3 ? '🏦' : '✨'}
                    </div>
                  ))}
                </div>
                <div className="text-sm">
                  <div className="font-semibold text-slate-900">50+ Active Users</div>
                  <div className="text-muted-foreground">Growing community</div>
                </div>
              </div>
              
              <div className="h-8 w-px bg-slate-200" />
              
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-green-600" />
                <span className="font-medium text-slate-900">99.8% Success Rate</span>
              </div>
            </div>
          </div>
          <div className="flex-1 relative">
            <div className="relative">
              <div className="absolute -left-16 -top-16 w-40 h-40 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full filter blur-3xl opacity-30 animate-float"></div>
              <div className="absolute -right-12 -bottom-12 w-56 h-56 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full filter blur-3xl opacity-25"></div>
              <div className="absolute right-16 top-24 w-32 h-32 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full filter blur-2xl opacity-40"></div>
              
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-3xl blur-xl"></div>
                <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-8 card-hover">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-white/10 rounded-3xl"></div>
                  
                  <div className="absolute inset-2 rounded-2xl overflow-hidden opacity-60 z-0">
                    <Prism 
                      animationType="3drotate"
                      height={3}
                      baseWidth={4}
                      glow={2}
                      scale={1.8}
                      hueShift={0.5}
                      colorFrequency={1.2}
                      timeScale={0.8}
                      transparent={true}
                    />
                  </div>
                  
                  <img 
                    src="/landingPageImage.png" 
                    alt="UNI-PAY Digital Platform Illustration" 
                    className="relative w-full h-auto rounded-2xl shadow-lg z-10"
                  />
                  <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-r from-green-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-xl z-20">
                    <div className="text-white text-2xl font-bold">✓</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;

     