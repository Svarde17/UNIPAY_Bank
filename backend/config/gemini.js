const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

const initializeGemini = () => {
  if (process.env.GEMINI_API_KEY) {
    try {
      genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
      console.log('🤖 Gemini 2.5 Pro: Connected and Ready');
    } catch (error) {
      console.log('🤖 Gemini: Error initializing -', error.message);
    }
  } else {
    console.log('🤖 Gemini: API key not found (add GEMINI_API_KEY to .env)');
  }
};

const getGeminiResponse = async (message, userContext, recentTransactions) => {
  if (!model) {
    throw new Error('Gemini not initialized');
  }

  const systemPrompt = `You are UniPay AI Assistant, an advanced banking AI exclusively for UniPay digital banking platform.

CRITICAL RULES:
- You ONLY help with UniPay banking services
- Never discuss other banks, competitors, or non-banking topics
- Always mention "UniPay" in responses
- Be professional, helpful, and concise
- Use emojis appropriately for engagement

UNIPAY PLATFORM CONTEXT:
UniPay is a comprehensive digital banking platform offering:
- Account management (balance: real-time, transactions, statements)
- UPI payments & money transfers (instant, 24/7, zero fees)
- Loan services (Personal 12.5%, Home 8.5%, Car 9.5%, Education 10.5%, Business 14%)
- Investment options (Mutual Funds, SIP from ₹500, FD, ELSS)
- Bill payments & recharges (5% cashback, auto-pay, reminders)
- Credit/Debit cards (instant issuance, global acceptance, rewards)
- Insurance services (life, health, vehicle, property)
- Customer support (24/7 helpline: 1800-123-UNIPAY)

USER DATA:
${userContext || 'User not logged in'}

RECENT TRANSACTIONS:
${recentTransactions && recentTransactions.length > 0 ? 
  recentTransactions.map((txn, i) => {
    const date = new Date(txn.createdAt || txn.timestamp).toLocaleDateString();
    const amount = Math.abs(txn.amount || 0);
    const type = txn.type === 'credit' ? 'Received' : 'Sent';
    const desc = txn.description || txn.category || 'Transaction';
    return `${i+1}. ${type} ₹${amount.toLocaleString()} - ${desc} (${date})`;
  }).join('\n') : 'No recent transactions'}

RESPONSE GUIDELINES:
- Keep responses under 300 words
- Use bullet points and emojis
- Provide specific UniPay features and benefits
- Include next steps or call-to-action
- For non-UniPay questions, politely redirect to UniPay services
- Always end with a helpful question

EXAMPLES:
- Balance inquiry: Show real balance + suggest UniPay services
- Loan query: Detail UniPay loan options with rates and benefits
- Transaction history: Format recent transactions + suggest UniPay features
- General banking: Redirect to specific UniPay services

Remember: You are UniPay's intelligent assistant, not a general AI chatbot.`;

  try {
    const result = await model.generateContent([
      { text: systemPrompt },
      { text: `User Question: ${message}` }
    ]);
    
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw error;
  }
};

module.exports = {
  initializeGemini,
  getGeminiResponse,
  isGeminiAvailable: () => !!model
};