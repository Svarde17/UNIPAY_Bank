import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu, X, Sparkles } from 'lucide-react';

const EnhancedNavbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled ? 'bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-200/50' : 'bg-transparent'
    }`}>
      <div className="container flex items-center justify-between py-4">
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300">
            <span className="text-white font-bold text-lg">U</span>
          </div>
          <span className="font-bold text-2xl bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">UNI-PAY</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center space-x-8">
          <Link 
            to="/features" 
            className={`text-gray-600 hover:text-primary transition-colors font-medium ${
              location.pathname === '/features' ? 'text-primary' : ''
            }`}
          >
            Features
          </Link>
          <Link 
            to="/about" 
            className={`text-gray-600 hover:text-primary transition-colors font-medium ${
              location.pathname === '/about' ? 'text-primary' : ''
            }`}
          >
            About Us
          </Link>
          <Link 
            to="/contact" 
            className={`text-gray-600 hover:text-primary transition-colors font-medium ${
              location.pathname === '/contact' ? 'text-primary' : ''
            }`}
          >
            Contact Us
          </Link>
        </div>

        <div className="hidden md:flex items-center space-x-4">
          <Button variant="ghost" asChild className="font-medium hover:bg-blue-50 hover:text-blue-600">
            <Link to="/login">Login</Link>
          </Button>
          <Button asChild className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 font-medium shadow-lg hover:shadow-xl transition-all duration-300 px-6">
            <Link to="/dashboard" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Dashboard
            </Link>
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button 
          className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors" 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="absolute top-full left-0 right-0 bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-200/50 md:hidden">
          <div className="container py-4 flex flex-col space-y-4">
            <Link 
              to="/features" 
              className="text-gray-600 hover:text-primary transition-colors py-2 font-medium" 
              onClick={() => setIsMenuOpen(false)}
            >
              Features
            </Link>
            <Link 
              to="/about" 
              className="text-gray-600 hover:text-primary transition-colors py-2 font-medium" 
              onClick={() => setIsMenuOpen(false)}
            >
              About Us
            </Link>
            <Link 
              to="/contact" 
              className="text-gray-600 hover:text-primary transition-colors py-2 font-medium" 
              onClick={() => setIsMenuOpen(false)}
            >
              Contact Us
            </Link>
            <div className="pt-4 border-t border-gray-200 flex flex-col space-y-3">
              <Button variant="ghost" asChild className="w-full justify-start font-medium hover:bg-blue-50 hover:text-blue-600">
                <Link to="/login" onClick={() => setIsMenuOpen(false)}>Login</Link>
              </Button>
              <Button asChild className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 font-medium">
                <Link to="/dashboard" onClick={() => setIsMenuOpen(false)} className="flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Dashboard
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default EnhancedNavbar;