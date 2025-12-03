import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageCircle, X, Send } from 'lucide-react';

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  text: string;
  timestamp: number;
}

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  useEffect(() => {
    if (isOpen && chatMessages.length === 0) {
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'bot',
        text: `Hello! 👋 I'm your UniPay AI assistant. I can help you with account information, payments, transactions, and banking queries. How can I assist you today?`,
        timestamp: Date.now()
      };
      setChatMessages([welcomeMessage]);
    }
  }, [isOpen, chatMessages.length]);

  const handleSendMessage = async () => {
    if (!message.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      text: message,
      timestamp: Date.now()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setMessage('');
    setIsLoading(true);

    // Simulate bot response
    setTimeout(() => {
      const botResponse = getBotResponse(message);
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        text: botResponse,
        timestamp: Date.now()
      };
      setChatMessages(prev => [...prev, botMessage]);
      setIsLoading(false);
    }, 1000);
  };

  const getBotResponse = (userMessage: string): string => {
    const msg = userMessage.toLowerCase();
    
    if (msg.includes('balance') || msg.includes('account')) {
      return 'Your current account balance is ₹25,000. You can check detailed balance information in your dashboard.';
    }
    if (msg.includes('transaction') || msg.includes('payment')) {
      return 'You can view your recent transactions in the Transactions section. Would you like me to help you with a specific transaction?';
    }
    if (msg.includes('loan') || msg.includes('credit')) {
      return 'I can help you with loan applications! You can apply for personal loans, home loans, or business loans through our Loans & Credit section.';
    }
    if (msg.includes('card') || msg.includes('debit') || msg.includes('credit card')) {
      return 'You can apply for debit or credit cards from your dashboard. Our cards come with great benefits and rewards!';
    }
    if (msg.includes('help') || msg.includes('support')) {
      return 'I\'m here to help! I can assist with:\n• Account balance and transactions\n• UPI payments and transfers\n• Bill payments and recharges\n• Loan applications\n• Card services';
    }
    
    return 'Thanks for your message! I\'m here to help with:\n• Account balance and transactions\n• UPI payments and transfers\n• Bill payments and recharges\n• Loan applications\n\nWhat would you like to know more about?';
  };



  return (
    <>
      {/* Chat Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          className="rounded-full w-14 h-14 bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200"
          title="Chat with Assistant"
        >
          <MessageCircle size={24} />
        </Button>
      </div>

      {/* Chat Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="flex-1 bg-black bg-opacity-50"
            onClick={() => setIsOpen(false)}
          />

          {/* Chat Panel */}
          <div className="w-80 bg-white shadow-xl animate-slide-in-right">
            <Card className="h-full rounded-none border-0 flex flex-col">
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Virtual Assistant</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    className="h-8 w-8 p-0"
                  >
                    <X size={16} />
                  </Button>
                </div>
              </CardHeader>

              <div className="flex flex-col flex-1 overflow-hidden">
                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {chatMessages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${
                        msg.type === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                          msg.type === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t p-4">
                  <div className="flex gap-2">
                    <Input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={isLoading ? "Thinking..." : "Type your message..."}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      className="flex-1"
                      disabled={isLoading}
                    />
                    <Button
                      onClick={handleSendMessage}
                      size="icon"
                      className="bg-blue-600 hover:bg-blue-700"
                      disabled={isLoading || !message.trim()}
                    >
                      {isLoading ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      ) : (
                        <Send size={16} />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;