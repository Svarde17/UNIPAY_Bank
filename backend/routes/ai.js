const express = require('express');
const router = express.Router();

// AI Chat endpoint
router.post('/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Get user context if available
    let userContext = '';
    let recentTransactions = [];
    if (userId) {
      try {
        const { getDB } = require('../config/firebase');
        const db = getDB();
        
        // Get user data
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          const userData = userDoc.data();
          userContext = `User has balance: ₹${userData.balance || 0}, Name: ${userData.name || 'User'}`;
        }
        
        // Get recent transactions
        const transactionsSnapshot = await db.collection('transactions')
          .where('userId', '==', userId)
          .orderBy('createdAt', 'desc')
          .limit(3)
          .get();
        
        recentTransactions = transactionsSnapshot.docs.map(doc => doc.data());
        
      } catch (e) {
        console.log('Could not fetch user context:', e.message);
      }
    }

    // Use OpenAI API (you'll need to add your API key)
    const response = await getAIResponse(message, userContext, recentTransactions);
    
    res.json({
      success: true,
      response: response
    });

  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({
      success: false,
      error: 'AI service temporarily unavailable',
      fallback: getFallbackResponse(req.body.message)
    });
  }
});

// AI Response function with Gemini Pro
async function getAIResponse(message, userContext, recentTransactions = []) {
  try {
    // Try Gemini 2.5 Pro first (most advanced)
    const { getGeminiResponse, isGeminiAvailable } = require('../config/gemini');
    
    if (isGeminiAvailable()) {
      console.log('🤖 Using Gemini 2.5 Pro for AI response');
      return await getGeminiResponse(message, userContext, recentTransactions);
    }
  } catch (error) {
    console.log('🤖 Gemini unavailable:', error.message);
  }
  
  try {
    // Fallback to OpenAI if available
    const { getOpenAIResponse, isOpenAIAvailable } = require('../config/openai');
    
    if (isOpenAIAvailable()) {
      console.log('🤖 Using OpenAI as fallback');
      return await getOpenAIResponse(message, userContext, recentTransactions);
    }
  } catch (error) {
    console.log('🤖 OpenAI unavailable:', error.message);
  }
  
  // Final fallback to smart local responses
  console.log('🤖 Using smart local responses');
  return getSmartLocalResponse(message, userContext, recentTransactions);
}

function getSmartLocalResponse(message, userContext, recentTransactions = []) {
  const lowerMessage = message.toLowerCase();
  
  // Check if question is UniPay/banking related
  const unipayKeywords = [
    'balance', 'account', 'money', 'payment', 'transfer', 'upi', 'loan', 'credit', 'debit',
    'card', 'bank', 'transaction', 'bill', 'recharge', 'investment', 'mutual fund', 'sip',
    'insurance', 'help', 'support', 'contact', 'service', 'interest', 'rate', 'charge',
    'atm', 'branch', 'app', 'mobile', 'security', 'safe', 'fraud', 'otp', 'pin',
    'unipay', 'deposit', 'withdraw', 'send', 'receive', 'cashback', 'offer', 'reward',
    'recent', 'history', 'last', 'show', 'transactions'
  ];
  
  const isUnipayRelated = unipayKeywords.some(keyword => lowerMessage.includes(keyword)) ||
                         lowerMessage.includes('what') || lowerMessage.includes('how') ||
                         lowerMessage.includes('when') || lowerMessage.includes('where') ||
                         lowerMessage.includes('hi') || lowerMessage.includes('hello') ||
                         lowerMessage.includes('help') || lowerMessage.includes('?');
  
  // If not UniPay related, politely redirect
  if (!isUnipayRelated) {
    return `I'm UniPay AI Assistant, specialized in helping with UniPay banking services only. I can assist you with:\n\n🏦 **UniPay Services:**\n• Account balance & transactions\n• UPI payments & money transfers\n• Loans & credit services\n• Investment options\n• Bill payments & recharges\n• Card services\n• Customer support\n\nPlease ask me something about UniPay banking services. How can I help you today?`;
  }

  // Recent Transactions
  if (lowerMessage.includes('transaction') || lowerMessage.includes('recent') || 
      lowerMessage.includes('history') || lowerMessage.includes('last')) {
    if (recentTransactions && recentTransactions.length > 0) {
      const transactionList = formatTransactions(recentTransactions);
      return `📋 **Your Recent UniPay Transactions:**\n\n${transactionList}\n\n📱 **View More:**\n• Complete history in UniPay app\n• Download statements\n• Filter by date/amount\n• Export to PDF/Excel\n\nNeed help with any specific transaction?`;
    } else {
      return `📋 **UniPay Transaction History**\n\nNo recent transactions found in your UniPay account.\n\n🚀 **Get Started:**\n• Send money via UPI\n• Pay bills & recharge\n• Add money to wallet\n• Apply for UniPay loans\n\nWhat would you like to do first?`;
    }
  }

  // UniPay Account Balance
  if (lowerMessage.includes('balance') || lowerMessage.includes('money')) {
    if (userContext && userContext.includes('balance: ₹')) {
      const balance = userContext.match(/balance: ₹(\d+)/)?.[1] || '0';
      return `💰 **Your UniPay Account Balance:** ₹${parseInt(balance).toLocaleString()}\n\n🚀 **Quick Actions:**\n• Add money via UPI/Cards\n• Send money to contacts\n• Pay bills and recharge\n• Invest in mutual funds\n• Apply for UniPay loans\n\nWhat would you like to do with your UniPay account?`;
    }
    return `💰 **UniPay Account Balance**\n\nTo check your balance, please log into your UniPay account. Once logged in, I can show you real-time balance information.\n\n📱 **UniPay Balance Features:**\n• Real-time balance updates\n• Transaction history\n• Spending analytics\n• Budget tracking\n\nNeed help logging into UniPay?`;
  }

  if (lowerMessage.includes('loan') || lowerMessage.includes('credit')) {
    return `🏦 **UniPay Loan Services**\n\n💳 **Available UniPay Loans:**\n• Personal Loan: 12.5% interest, up to ₹10L\n• Home Loan: 8.5% interest, up to ₹2Cr\n• Car Loan: 9.5% interest, up to ₹50L\n• Education Loan: 10.5% interest, up to ₹1.5Cr\n• Business Loan: 14% interest, up to ₹5Cr\n\n⚡ **UniPay Loan Benefits:**\n• Instant approval in 24 hours\n• 100% digital process\n• Flexible EMI options\n• No hidden charges\n• Direct credit to UniPay account\n\n📋 **Apply Now:** Visit Loans section in your UniPay dashboard\n\nWhich UniPay loan interests you?`;
  }

  if (lowerMessage.includes('upi') || lowerMessage.includes('send money') || lowerMessage.includes('transfer')) {
    return `📱 **UniPay UPI Services**\n\n🚀 **Send Money via UniPay:**\n1. Open UniPay app/dashboard\n2. Click 'Send Money'\n3. Enter UPI ID or mobile\n4. Add amount and note\n5. Confirm with UniPay PIN\n6. Money sent instantly!\n\n💡 **UniPay UPI Features:**\n• Zero transaction fees\n• 24/7 availability\n• Instant transfers\n• QR code payments\n• Request money feature\n\n🔒 **Security:** All UniPay UPI transactions are secured with bank-grade encryption\n\nNeed help with your UniPay UPI setup?`;
  }

  if (lowerMessage.includes('investment') || lowerMessage.includes('mutual fund') || lowerMessage.includes('sip')) {
    return `💰 **UniPay Investment Services**\n\n📈 **UniPay Mutual Funds:**\n• Equity Funds: 12-15% expected returns\n• Debt Funds: 6-8% expected returns\n• Hybrid Funds: 8-12% expected returns\n• ELSS: Tax saving + growth\n\n🔄 **UniPay SIP Features:**\n• Start with just ₹500/month\n• Auto-debit from UniPay account\n• Zero brokerage fees\n• Real-time portfolio tracking\n• Tax-saving options\n\n🎯 **UniPay Investment Benefits:**\n• Direct fund investments\n• Expert recommendations\n• Goal-based planning\n• Easy redemption to UniPay account\n\nReady to start investing with UniPay?`;
  }

  if (lowerMessage.includes('bill') || lowerMessage.includes('recharge') || lowerMessage.includes('electricity')) {
    return `⚡ **UniPay Bill Payment Services**\n\n💡 **Pay Bills via UniPay:**\n• Electricity, Gas, Water bills\n• Broadband & Landline\n• DTH & Cable TV\n• Municipal taxes\n• Insurance premiums\n\n📱 **UniPay Recharge Services:**\n• Mobile prepaid recharge\n• Postpaid bill payment\n• DTH recharge\n• Data card top-ups\n\n🎁 **UniPay Bill Payment Benefits:**\n• Instant payment from UniPay wallet\n• 5% cashback on all bills\n• Auto-pay setup available\n• Bill reminders via UniPay app\n• Complete payment history\n\nWhich bill would you like to pay through UniPay?`;
  }

  if (lowerMessage.includes('card') || lowerMessage.includes('debit') || lowerMessage.includes('credit card')) {
    return `💳 **UniPay Card Services**\n\n🏦 **UniPay Debit Cards:**\n• Instant digital issuance\n• Global acceptance (Visa/Mastercard)\n• Contactless payments\n• Free ATM withdrawals\n• Direct link to UniPay account\n\n💎 **UniPay Credit Cards:**\n• Up to ₹5L credit limit\n• Reward points on every purchase\n• EMI conversion facility\n• Travel insurance benefits\n• Fuel surcharge waiver\n\n🛡️ **UniPay Card Security:**\n• Real-time SMS alerts\n• Spend limit controls\n• Instant block/unblock via app\n• Advanced fraud protection\n\nApply for UniPay cards directly from your dashboard!`;
  }

  if (lowerMessage.includes('help') || lowerMessage.includes('support') || lowerMessage.includes('contact')) {
    return `🤝 **UniPay Customer Support**\n\n📞 **Contact UniPay:**\n• 24/7 Helpline: 1800-123-UNIPAY\n• Email: support@unipay.com\n• Live Chat: Available in UniPay app\n• Video Call: For complex issues\n\n🏢 **Visit UniPay Branch:**\n• 2,500+ UniPay branches nationwide\n• Expert UniPay relationship managers\n• Instant issue resolution\n• Account opening assistance\n\n⚡ **UniPay Self-Help:**\n• Account issues: Check UniPay app settings\n• Payment problems: Transaction history\n• Card issues: Block/unblock in app\n• Technical issues: App troubleshooting\n\nWhat specific UniPay service do you need help with?`;
  }

  if (lowerMessage.includes('security') || lowerMessage.includes('safe') || lowerMessage.includes('fraud')) {
    return `🔒 **UniPay Security Features**\n\n🛡️ **UniPay Protection:**\n• 256-bit SSL encryption\n• Two-factor authentication\n• Biometric login (fingerprint/face)\n• Real-time fraud monitoring\n• AI-powered transaction analysis\n\n⚠️ **UniPay Safety Tips:**\n• Never share UniPay OTP/PIN\n• Use official UniPay app only\n• Verify UniPay URLs (unipay.com)\n• Report suspicious activity immediately\n\n🚨 **UniPay Emergency Support:**\n• Immediately call: 1800-123-UNIPAY\n• Block cards via UniPay app\n• Change UniPay passwords\n• Monitor all UniPay transactions\n\nYour money is 100% safe with UniPay's advanced security!`;
  }

  // UniPay-specific contextual responses
  if (lowerMessage.includes('how') || lowerMessage.includes('what') || lowerMessage.includes('when')) {
    return `I'm your UniPay AI Assistant! I can help you with:\n\n🏦 **UniPay Banking:**\n• Account management\n• Money transfers & UPI\n• Bill payments & recharges\n\n💰 **UniPay Financial Services:**\n• Loans & credit cards\n• Investments & SIP\n• Insurance products\n\n📱 **UniPay Digital Services:**\n• Mobile app features\n• Card services\n• Customer support\n\n💡 **Try asking:**\n• "What's my UniPay balance?"\n• "How to apply for UniPay loan?"\n• "UniPay UPI payment process"\n• "UniPay card benefits"\n\nWhat UniPay service interests you?`;
  }

  // Default UniPay-specific response
  return `I understand you're asking about "${message}". As your **UniPay AI Assistant**, I specialize in UniPay banking services:\n\n✅ **UniPay Services I Can Help With:**\n• Check UniPay account balance\n• UniPay UPI payments & transfers\n• UniPay loan applications\n• Bill payments via UniPay\n• UniPay investment options\n• UniPay card services\n• UniPay customer support\n\n💡 **Try asking about UniPay:**\n• "Show my UniPay balance"\n• "How to send money via UniPay?"\n• "UniPay loan options"\n• "Pay bills through UniPay"\n\nHow can I help you with UniPay services today?`;
}

// Format transactions for display
function formatTransactions(transactions) {
  if (!transactions || transactions.length === 0) {
    return 'No recent transactions found.';
  }
  
  return transactions.map((txn, index) => {
    const date = new Date(txn.createdAt || txn.timestamp).toLocaleDateString();
    const amount = Math.abs(txn.amount || 0);
    const type = txn.type === 'credit' ? '✅ Received' : '💸 Sent';
    const description = txn.description || txn.category || 'Transaction';
    
    return `${index + 1}. ${type} ₹${amount.toLocaleString()} - ${description} (${date})`;
  }).join('\n');
}

function getFallbackResponse(message) {
  return `I'm temporarily having trouble processing your request. However, I can still help you with basic banking queries. Please try asking about balance, payments, loans, or contact our support at 1800-123-UNIPAY for immediate assistance.`;
}

module.exports = router;