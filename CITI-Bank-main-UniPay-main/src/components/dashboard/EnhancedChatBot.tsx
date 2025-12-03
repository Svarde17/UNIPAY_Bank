import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, X, Send, Bot, User, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { useTransactions } from '@/hooks/useTransactions';
import { useBankAccount } from '@/hooks/useBankAccount';
import { auth } from '@/firebase/firebaseConfig';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

const EnhancedChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { transactions } = useTransactions();
  const { account } = useBankAccount();
  const currentUser = auth.currentUser;

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isLoading) {
      scrollToBottom();
    }
  }, [isLoading]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Hello${currentUser?.displayName ? ` ${currentUser.displayName}` : ''}! 👋 I'm your UniPay AI assistant. I can help you with account information, payments, transactions, and banking queries. How can I assist you today?`,
        timestamp: Date.now()
      };
      setMessages([welcomeMessage]);
    }
  }, [isOpen, currentUser]);

  const getAIResponse = async (input: string): Promise<string> => {
    try {
      const userId = localStorage.getItem('userId');
      
      // Call real AI service
      const response = await fetch('http://localhost:5000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: input,
          userId: userId
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        return data.response;
      } else {
        // Use fallback if AI service fails
        return data.fallback || getLocalResponse(input, null);
      }
      
    } catch (error) {
      console.error('AI Service Error:', error);
      return getLocalResponse(input, null);
    }
  };
  
  const getLocalResponse = (input: string, userData: any): string => {
    const lowerInput = input.toLowerCase();
    
    // Greetings - expanded
    if (lowerInput.includes('hi') || lowerInput.includes('hello') || lowerInput.includes('hey') || 
        lowerInput.includes('good morning') || lowerInput.includes('good afternoon') || 
        lowerInput.includes('good evening') || lowerInput.includes('namaste')) {
      return `Hello! 👋 I'm your UniPay AI assistant. I can help you with banking services, account information, payments, and more. What would you like to know?`;
    }
    
    // Name/Identity - expanded
    if (lowerInput.includes('name') || lowerInput.includes('who are you') || 
        lowerInput.includes('what are you') || lowerInput.includes('introduce')) {
      return `I'm UniPay AI Assistant, your personal banking helper! I can assist you with account management, payments, loans, and all your banking needs. How can I help you today?`;
    }
    
    // Enhanced responses with real data
    console.log('Checking userData:', userData);
    if (userData && userData.balance && userData.balance.balance > 0) {
      if (lowerInput.includes('balance')) {
        const balance = userData.balance.balance || 0;
        const totalSpent = userData.balance.totalSpent || 0;
        console.log('Using balance data:', { balance, totalSpent });
        return `💰 Your Account Summary:\n\n• Current Balance: ₹${balance.toLocaleString()}\n• Total Spent: ₹${totalSpent.toLocaleString()}\n• Available for transactions: ₹${balance.toLocaleString()}\n\nYou can add money, make payments, or transfer funds anytime!`;
      }
    }
    
    // Fallback to account hook data if API data not available
    if (lowerInput.includes('balance')) {
      const hookBalance = account?.balance || 0;
      console.log('Using hook balance:', hookBalance);
      if (hookBalance > 0) {
        return `💰 Your Account Balance: ₹${hookBalance.toLocaleString()}\n\nYou can add money, make payments, or transfer funds anytime through your dashboard!`;
      }
      return `Your current balance is ₹0. You can add money, make payments, or transfer funds anytime through your dashboard!`;
    }
    
    // Transactions
    if (lowerInput.includes('transaction') || lowerInput.includes('payment')) {
      const recentCount = transactions.length;
      return `You have ${recentCount} recent transactions. ${recentCount > 0 ? `Your last transaction was for ₹${Math.abs(transactions[0]?.amount || 0).toLocaleString()}.` : 'No transactions yet.'} You can view all transactions in your dashboard.`;
    }
    
    // Loans
    if (lowerInput.includes('loan') || lowerInput.includes('credit')) {
      return `🏦 UniPay Loan Services:\n\n• Personal Loans - 12.5% interest, up to ₹10L\n• Home Loans - 8.5% interest, up to ₹2Cr\n• Car Loans - 9.5% interest, up to ₹50L\n• Education Loans - 10.5% interest, up to ₹1.5Cr\n• Business Loans - 14% interest, up to ₹5Cr\n\nInstant approval available! Visit Loans & Credit section to apply.`;
    }
    
    // Mutual Funds
    if (lowerInput.includes('mutual fund') || lowerInput.includes('investment') || lowerInput.includes('sip')) {
      return `💰 Investment Options:\n\n• Mutual Funds - Equity, Debt, Hybrid funds\n• SIP - Start with just ₹500/month\n• ELSS - Tax saving funds\n• Index Funds - Low cost investing\n• Gold ETFs - Digital gold investment\n\nExpected returns: 8-15% annually. Start investing through our Analytics section!`;
    }
    
    // Cards
    if (lowerInput.includes('card') || lowerInput.includes('debit') || lowerInput.includes('credit card')) {
      return `💳 UniPay Card Services:\n\n• Debit Cards - Instant issuance, global acceptance\n• Credit Cards - Up to ₹5L limit, rewards program\n• Virtual Cards - For online shopping\n• Contactless payments - Tap & pay\n\nApply from your dashboard - instant approval available!`;
    }
    
    // UPI
    if (lowerInput.includes('upi') || lowerInput.includes('send money')) {
      return `📱 UPI Services:\n\n• Send money instantly to any UPI ID\n• Scan QR codes for payments\n• Request money from contacts\n• Pay merchants directly\n\nYour UPI ID: ${currentUser?.email || 'Set up in profile'}\n\nClick 'Send Money' on dashboard to get started!`;
    }
    
    // Bills & Recharge
    if (lowerInput.includes('bill') || lowerInput.includes('recharge')) {
      return `🔌 Bill Payment & Recharge:\n\n• Electricity, Gas, Water bills\n• Mobile & DTH recharge\n• Broadband & landline\n• Insurance premiums\n• Municipal taxes\n\nGet cashback on all bill payments! Visit Services section.`;
    }
    
    // Help
    if (lowerInput.includes('help') || lowerInput.includes('support')) {
      return `🤝 I can help you with:\n\n• Account balance & transactions\n• UPI payments & transfers\n• Loan applications & status\n• Investment options (MF, SIP, FD)\n• Insurance services\n• Bill payments & recharges\n• Card services\n• General banking queries\n\nWhat specific service do you need help with?`;
    }
    
    // Security & Safety
    if (lowerInput.includes('security') || lowerInput.includes('safe') || lowerInput.includes('fraud')) {
      return `🔒 UniPay Security Features:\n\n• 256-bit SSL encryption\n• Two-factor authentication\n• Real-time fraud monitoring\n• Secure OTP verification\n• Account freeze options\n\nYour money and data are completely safe with us!`;
    }
    
    // Interest rates
    if (lowerInput.includes('interest') || lowerInput.includes('rate') || lowerInput.includes('charges')) {
      return `💰 Current Interest Rates:\n\n• Savings Account: 4% p.a.\n• Fixed Deposits: 6.5% p.a.\n• Personal Loans: 12.5% p.a.\n• Home Loans: 8.5% p.a.\n• Credit Cards: 3.5% monthly\n\nNo hidden charges, transparent pricing!`;
    }
    
    // Customer service
    if (lowerInput.includes('contact') || lowerInput.includes('customer service') || 
        lowerInput.includes('phone') || lowerInput.includes('email')) {
      return `📞 Contact UniPay Support:\n\n• 24/7 Helpline: 1800-123-UNIPAY\n• Email: support@unipay.com\n• Live Chat: Available in app\n• Branch Locator: Find nearest branch\n\nWe're here to help you anytime!`;
    }
    
    // Account opening
    if (lowerInput.includes('open account') || lowerInput.includes('new account') || 
        lowerInput.includes('registration') || lowerInput.includes('sign up')) {
      return `🏦 Open UniPay Account:\n\n• Zero balance account\n• Instant digital onboarding\n• Free debit card\n• UPI & net banking\n• Mobile app access\n\nJust need Aadhaar & PAN to get started!`;
    }
    
    // ATM & branches
    if (lowerInput.includes('atm') || lowerInput.includes('branch') || lowerInput.includes('location')) {
      return `🏧 UniPay Network:\n\n• 50,000+ ATMs nationwide\n• 2,500+ branches\n• Free ATM withdrawals\n• Cash deposit machines\n• 24/7 accessibility\n\nFind nearest ATM/branch in our app!`;
    }
    
    // Mobile app
    if (lowerInput.includes('app') || lowerInput.includes('mobile') || lowerInput.includes('download')) {
      return `📱 UniPay Mobile App:\n\n• Available on iOS & Android\n• Biometric login\n• Instant payments\n• Bill reminders\n• Investment tracking\n\nDownload from App Store or Play Store!`;
    }
    
    // Offers & rewards
    if (lowerInput.includes('offer') || lowerInput.includes('cashback') || 
        lowerInput.includes('reward') || lowerInput.includes('discount')) {
      return `🎁 Current Offers:\n\n• 5% cashback on UPI payments\n• 10% off on bill payments\n• Zero forex charges abroad\n• Reward points on every transaction\n• Special merchant discounts\n\nCheck 'Offers' section for more deals!`;
    }
    
    // Default response - expanded with more variety
    const defaultResponses = [
      `I understand you're looking for help! I can assist you with:\n\n• Account balance & transactions\n• Loans & credit services\n• Investment options (Mutual Funds, FD)\n• UPI payments & transfers\n• Insurance services\n• Bill payments & recharges\n• Security & safety features\n• Interest rates & charges\n\nWhat specific service interests you?`,
      `Thanks for reaching out! I'm here to help with:\n\n• Banking services & account info\n• Loan applications & investment advice\n• Payment solutions & card services\n• Insurance & bill payments\n• Customer support & contact info\n• Mobile app features\n• Current offers & rewards\n\nHow can I assist you today?`,
      `I'm your UniPay assistant and I can help with many things! Try asking about:\n\n• "What's my balance?"\n• "How to apply for loans?"\n• "UPI payment process"\n• "Investment options"\n• "Customer service contact"\n• "Current offers"\n\nWhat would you like to know more about?`
    ];
    
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: Date.now()
    };

    const currentInput = inputMessage;
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setShowSuggestions(false);

    try {
      const response = await getAIResponse(currentInput);
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment, or contact our support team for immediate assistance.",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputMessage(suggestion);
    setShowSuggestions(false);
  };

  const clearChat = () => {
    setMessages([]);
    setShowSuggestions(true);
    
    const welcomeMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: `Hello${currentUser?.displayName ? ` ${currentUser.displayName}` : ''}! 👋 I'm your UniPay AI assistant. How can I assist you today?`,
      timestamp: Date.now()
    };
    setMessages([welcomeMessage]);
  };

  const suggestions = [
    'What is my account balance?',
    'Show recent transactions', 
    'How to send money via UPI?',
    'What loans are available?',
    'Current interest rates',
    'Security features',
    'Customer service contact',
    'Current offers & cashback',
    'How to pay bills?',
    'Investment options',
    'Mobile app features',
    'ATM locations'
  ];

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50 md:bottom-6 md:right-6">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full animate-pulse opacity-75"></div>
          <Button
            onClick={() => setIsOpen(true)}
            className="relative h-16 w-16 rounded-full shadow-2xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-110"
            size="icon"
          >
            <div className="relative">
              <MessageCircle className="h-7 w-7" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
            </div>
          </Button>
        </div>
        
        <div className="absolute bottom-20 right-0 bg-white rounded-lg shadow-lg p-3 max-w-xs transform translate-x-2 opacity-0 animate-fade-in-up animation-delay-1000 hidden md:block">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span className="font-medium">AI Assistant Ready!</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Ask me anything about your banking needs
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-2 right-2 w-[95vw] max-w-sm h-[85vh] max-h-[28rem] shadow-2xl z-50 bg-white rounded-lg border sm:bottom-4 sm:right-4 sm:w-[90vw] sm:max-w-md sm:h-[80vh] sm:max-h-[30rem] md:bottom-6 md:right-6 md:w-96 md:h-[32rem] md:max-h-[32rem] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-2 sm:p-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg flex-shrink-0">
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-full flex items-center justify-center">
            <Bot className="h-3 w-3 sm:h-4 sm:w-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-semibold">UniPay AI Assistant</div>
            <div className="text-xs opacity-90 hidden sm:block">Powered by AI</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={clearChat}
            className="h-6 w-6 sm:h-8 sm:w-8 text-white hover:bg-white/20"
          >
            <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(false)}
            className="h-6 w-6 sm:h-8 sm:w-8 text-white hover:bg-white/20"
          >
            <X className="h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        </div>
      </div>
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-3 sm:space-y-4 bg-gradient-to-b from-slate-50 to-white">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex items-start gap-1 sm:gap-2 max-w-[90%] sm:max-w-[85%] ${
              message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            }`}>
              <div className={`w-5 h-5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.role === 'user' 
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white' 
                  : 'bg-gradient-to-r from-green-500 to-blue-500 text-white'
              }`}>
                {message.role === 'user' ? <User className="h-2 w-2 sm:h-3 sm:w-3" /> : <Bot className="h-2 w-2 sm:h-3 sm:w-3" />}
              </div>
              
              <div className={`p-2 sm:p-3 rounded-2xl text-xs sm:text-sm shadow-sm ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-md'
                  : 'bg-white border border-gray-200 rounded-bl-md'
              }`}>
                <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
                <div className={`text-xs mt-1 sm:mt-2 opacity-70 ${
                  message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  {new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start gap-1 sm:gap-2">
              <div className="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-r from-green-500 to-blue-500 text-white flex items-center justify-center">
                <Bot className="h-2 w-2 sm:h-3 sm:w-3" />
              </div>
              <div className="bg-white border border-gray-200 p-2 sm:p-3 rounded-2xl rounded-bl-md shadow-sm">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                  <span className="text-xs sm:text-sm text-muted-foreground">AI is thinking...</span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {showSuggestions && messages.length <= 1 && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground font-medium px-1">Suggested questions:</div>
            <div className="flex flex-wrap gap-1 sm:gap-2">
              {suggestions.slice(0, 2).map((suggestion, index) => (
                <Badge
                  key={index}
                  variant="outline"
                  className="cursor-pointer hover:bg-blue-50 hover:border-blue-300 transition-colors text-xs py-1 px-2 text-center"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} className="h-4" />
      </div>
      
      {/* Input Area */}
      <div className="p-2 sm:p-4 border-t bg-white rounded-b-lg flex-shrink-0">
        <div className="flex space-x-1 sm:space-x-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask me anything..."
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            className="flex-1 border-2 focus:border-blue-300 transition-colors text-sm"
            disabled={isLoading}
            autoComplete="off"
          />
          <Button 
            onClick={handleSendMessage} 
            size="icon"
            disabled={isLoading || !inputMessage.trim()}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-200 h-8 w-8 sm:h-10 sm:w-10"
          >
            {isLoading ? (
              <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
            ) : (
              <Send className="h-3 w-3 sm:h-4 sm:w-4" />
            )}
          </Button>
        </div>
        
        <div className="flex items-center justify-center mt-1 sm:mt-2">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="w-2 h-2 sm:w-3 sm:h-3" />
            <span className="hidden sm:inline">Powered by AI</span>
            <span className="sm:hidden">AI</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedChatBot;