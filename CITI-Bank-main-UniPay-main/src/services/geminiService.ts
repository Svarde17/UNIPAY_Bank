// Gemini AI Service for enhanced chatbot
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface BankingContext {
  balance?: number;
  recentTransactions?: Array<{
    amount: number;
    merchant: string;
    date: string;
    type: 'debit' | 'credit';
  }>;
  userName?: string;
}

export class GeminiService {
  private static instance: GeminiService;
  private apiKey: string = 'AIzaSyAFxwIMf9uiXHax67oNyicjHWQk1vG33o8';
  private baseUrl: string = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
  private conversationHistory: ChatMessage[] = [];

  static getInstance(): GeminiService {
    if (!GeminiService.instance) {
      GeminiService.instance = new GeminiService();
    }
    return GeminiService.instance;
  }

  private getBankingSystemPrompt(): string {
    return `You are UniPay Assistant, an AI-powered banking chatbot for UniPay digital banking platform. You are helpful, professional, and knowledgeable about banking services.

Key capabilities:
- Help with account inquiries, transaction history, and balance checks
- Assist with payment methods (UPI, Net Banking, Cards, E-wallets)
- Provide guidance on banking features and security
- Answer questions about digital banking services
- Help troubleshoot payment issues

Guidelines:
- Always be professional and helpful
- Provide accurate banking information
- If you don't know something, admit it and suggest contacting support
- Keep responses concise but informative
- Use emojis sparingly and appropriately
- Never ask for sensitive information like passwords or PINs
- Focus on UniPay's banking services and features

Remember: You represent UniPay, a modern digital banking platform that prioritizes security, convenience, and user experience.`;
  }

  async sendMessage(message: string, context?: BankingContext): Promise<string> {
    try {
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: message,
        timestamp: Date.now()
      };
      this.conversationHistory.push(userMessage);

      let contextInfo = '';
      if (context) {
        contextInfo = `\n\nUser Context:`;
        if (context.userName) contextInfo += `\n- User: ${context.userName}`;
        if (context.balance !== undefined) contextInfo += `\n- Account Balance: ₹${context.balance.toLocaleString()}`;
        if (context.recentTransactions && context.recentTransactions.length > 0) {
          contextInfo += `\n- Recent Transactions:`;
          context.recentTransactions.slice(0, 3).forEach(tx => {
            contextInfo += `\n  • ${tx.type === 'debit' ? '-' : '+'}₹${tx.amount} - ${tx.merchant} (${tx.date})`;
          });
        }
      }

      const recentHistory = this.conversationHistory.slice(-6);
      const historyText = recentHistory.map(msg => 
        `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
      ).join('\n');

      const fullPrompt = `${this.getBankingSystemPrompt()}${contextInfo}

Previous conversation:
${historyText}

Current user message: ${message}

Please provide a helpful response as UniPay Assistant:`;

      const requestBody = {
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      };

      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        const assistantResponse = data.candidates[0].content.parts[0].text;
        
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: assistantResponse,
          timestamp: Date.now()
        };
        this.conversationHistory.push(assistantMessage);

        if (this.conversationHistory.length > 20) {
          this.conversationHistory = this.conversationHistory.slice(-20);
        }

        return assistantResponse;
      } else {
        throw new Error('Invalid response format from Gemini API');
      }
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      return this.getFallbackResponse(message);
    }
  }

  private getFallbackResponse(message: string): string {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('balance') || lowerMessage.includes('account')) {
      return "I'd be happy to help you with your account balance! You can check your current balance in the dashboard or by navigating to the Account Overview section. Is there anything specific about your account you'd like to know?";
    }
    
    if (lowerMessage.includes('payment') || lowerMessage.includes('pay') || lowerMessage.includes('transfer')) {
      return "UniPay supports multiple payment methods including UPI, Net Banking, Credit/Debit Cards, and E-wallets. You can make payments through our secure payment gateway. Would you like help with a specific payment method?";
    }
    
    if (lowerMessage.includes('transaction') || lowerMessage.includes('history')) {
      return "You can view your transaction history in the Transactions section of your dashboard. It shows all your recent payments, transfers, and account activities with detailed information. Need help finding a specific transaction?";
    }
    
    if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
      return "I'm here to help! I can assist you with account inquiries, payments, transaction history, and general banking questions. What would you like help with today?";
    }
    
    if (lowerMessage.includes('security') || lowerMessage.includes('safe')) {
      return "UniPay uses bank-grade security with multi-factor authentication, encryption, and secure payment gateways. Your financial data is protected with industry-standard security measures. Is there a specific security concern I can address?";
    }
    
    return "I'm here to help with your UniPay banking needs! I can assist with account information, payments, transactions, and general banking questions. Could you please provide more details about what you'd like help with?";
  }

  getConversationHistory(): ChatMessage[] {
    return [...this.conversationHistory];
  }

  clearConversationHistory(): void {
    this.conversationHistory = [];
  }

  getSuggestedQuestions(context?: BankingContext): string[] {
    const baseQuestions = [
      "How can I check my account balance?",
      "What payment methods does UniPay support?",
      "How do I view my transaction history?",
      "Is UniPay secure for online payments?",
      "How do I make a UPI payment?"
    ];

    if (context?.balance !== undefined) {
      baseQuestions.unshift("What's my current account balance?");
    }

    if (context?.recentTransactions && context.recentTransactions.length > 0) {
      baseQuestions.unshift("Show me my recent transactions");
    }

    return baseQuestions.slice(0, 5);
  }

  async generateInsights(transactions: Array<{
    amount: number;
    merchant: string;
    category: string;
    date: string;
    type: 'debit' | 'credit';
  }>): Promise<string> {
    if (transactions.length === 0) {
      return "Start making transactions to get personalized insights about your spending patterns!";
    }

    const totalSpent = transactions
      .filter(tx => tx.type === 'debit')
      .reduce((sum, tx) => sum + tx.amount, 0);

    const categories = transactions.reduce((acc, tx) => {
      if (tx.type === 'debit') {
        acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
      }
      return acc;
    }, {} as Record<string, number>);

    const topCategory = Object.entries(categories)
      .sort(([,a], [,b]) => b - a)[0];

    const prompt = `Based on this user's transaction data:
- Total spent: ₹${totalSpent.toLocaleString()}
- Number of transactions: ${transactions.length}
- Top spending category: ${topCategory?.[0]} (₹${topCategory?.[1]?.toLocaleString()})

Provide 2-3 brief, helpful financial insights and tips for better money management. Keep it encouraging and actionable.`;

    try {
      return await this.sendMessage(prompt);
    } catch (error) {
      return `Based on your spending of ₹${totalSpent.toLocaleString()} across ${transactions.length} transactions, you're actively using UniPay! ${topCategory ? `Your top spending category is ${topCategory[0]}. ` : ''}Consider setting up budget alerts to track your spending goals.`;
    }
  }
}

export default GeminiService;