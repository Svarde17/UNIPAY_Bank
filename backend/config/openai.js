// OpenAI Configuration
// To use real OpenAI, add your API key to .env file:
// OPENAI_API_KEY=your_openai_api_key_here

let openai = null;

const initializeOpenAI = () => {
  if (process.env.OPENAI_API_KEY) {
    try {
      // Uncomment and install openai package to use real OpenAI
      // const { OpenAI } = require('openai');
      // openai = new OpenAI({
      //   apiKey: process.env.OPENAI_API_KEY
      // });
      console.log('🤖 OpenAI: Ready (add API key to enable)');
    } catch (error) {
      console.log('🤖 OpenAI: Package not installed (npm install openai)');
    }
  } else {
    console.log('🤖 OpenAI: Using smart local responses (add OPENAI_API_KEY to .env for real AI)');
  }
};

const getOpenAIResponse = async (message, userContext) => {
  if (!openai) {
    throw new Error('OpenAI not configured');
  }

  const systemPrompt = `You are UniPay AI Assistant, exclusively designed to help with UniPay banking services only.

IMPORTANT: You ONLY answer questions about UniPay services. For any non-UniPay questions, politely redirect to UniPay services.

UNIPAY SERVICES ONLY:
- UniPay account management and balance
- UniPay UPI payments and transfers
- UniPay loan services (Personal, Home, Car, Education, Business)
- UniPay investment options (Mutual Funds, SIP, FD)
- Bill payments through UniPay
- UniPay insurance services
- UniPay credit/debit cards
- UniPay customer support
- UniPay mobile app features
- UniPay security features

USER CONTEXT: ${userContext || 'No specific user data available'}

STRICT GUIDELINES:
- ONLY discuss UniPay services and features
- Always mention "UniPay" in responses
- If asked about other banks/services, say: "I only assist with UniPay services"
- If asked general questions unrelated to banking, redirect to UniPay services
- For non-UniPay topics, politely decline and offer UniPay alternatives
- Always brand responses with "UniPay"
- Keep responses under 200 words
- Use emojis and bullet points

REMEMBER: You are UniPay's assistant, not a general AI chatbot.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      max_tokens: 300,
      temperature: 0.7
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI API Error:', error);
    throw error;
  }
};

module.exports = {
  initializeOpenAI,
  getOpenAIResponse,
  isOpenAIAvailable: () => !!openai
};