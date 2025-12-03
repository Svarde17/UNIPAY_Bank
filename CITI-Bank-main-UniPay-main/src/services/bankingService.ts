// Professional Banking Service for all bank integrations
export interface Bank {
  id: string;
  name: string;
  shortName: string;
  logo: string;
  color: string;
  upiHandle: string;
  netBankingUrl: string;
  isPopular: boolean;
  category: 'public' | 'private' | 'cooperative' | 'foreign';
}

export interface BankAccount {
  id: string;
  bankId: string;
  accountNumber: string;
  accountType: 'savings' | 'current' | 'salary';
  balance: number;
  holderName: string;
  ifscCode: string;
  branchName: string;
}

export interface Transaction {
  id: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  type: 'debit' | 'credit';
  method: 'upi' | 'netbanking' | 'card' | 'wallet';
  status: 'pending' | 'success' | 'failed';
  timestamp: number;
  description: string;
  transactionRef: string;
  charges?: number;
}

export const INDIAN_BANKS: Bank[] = [
  // Public Sector Banks
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'SBI',
    logo: '🏛️',
    color: '#1e40af',
    upiHandle: 'sbi',
    netBankingUrl: 'https://retail.onlinesbi.sbi/',
    isPopular: true,
    category: 'public'
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    logo: '🏦',
    color: '#dc2626',
    upiHandle: 'pnb',
    netBankingUrl: 'https://netpnb.com/',
    isPopular: true,
    category: 'public'
  },
  {
    id: 'boi',
    name: 'Bank of India',
    shortName: 'BOI',
    logo: '🏛️',
    color: '#059669',
    upiHandle: 'boi',
    netBankingUrl: 'https://www.bankofindia.co.in/',
    isPopular: false,
    category: 'public'
  },
  {
    id: 'bob',
    name: 'Bank of Baroda',
    shortName: 'BOB',
    logo: '🏦',
    color: '#ea580c',
    upiHandle: 'bob',
    netBankingUrl: 'https://www.bankofbaroda.in/',
    isPopular: true,
    category: 'public'
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    shortName: 'Canara',
    logo: '🏛️',
    color: '#7c3aed',
    upiHandle: 'cnrb',
    netBankingUrl: 'https://netbanking.canarabank.com/',
    isPopular: true,
    category: 'public'
  },
  
  // Private Sector Banks
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC',
    logo: '🏦',
    color: '#dc2626',
    upiHandle: 'hdfcbank',
    netBankingUrl: 'https://netbanking.hdfcbank.com/',
    isPopular: true,
    category: 'private'
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI',
    logo: '🏛️',
    color: '#ea580c',
    upiHandle: 'icici',
    netBankingUrl: 'https://infinity.icicibank.com/',
    isPopular: true,
    category: 'private'
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    shortName: 'Axis',
    logo: '🏦',
    color: '#7c2d12',
    upiHandle: 'axisbank',
    netBankingUrl: 'https://www.axisbank.com/',
    isPopular: true,
    category: 'private'
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak',
    logo: '🏛️',
    color: '#dc2626',
    upiHandle: 'kotak',
    netBankingUrl: 'https://netbanking.kotak.com/',
    isPopular: true,
    category: 'private'
  },
  {
    id: 'yes',
    name: 'Yes Bank',
    shortName: 'YES',
    logo: '🏦',
    color: '#1e40af',
    upiHandle: 'yesbank',
    netBankingUrl: 'https://www.yesbank.in/',
    isPopular: true,
    category: 'private'
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    shortName: 'IndusInd',
    logo: '🏛️',
    color: '#059669',
    upiHandle: 'indus',
    netBankingUrl: 'https://www.indusind.com/',
    isPopular: false,
    category: 'private'
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    shortName: 'Federal',
    logo: '🏦',
    color: '#7c3aed',
    upiHandle: 'federal',
    netBankingUrl: 'https://www.federalbank.co.in/',
    isPopular: false,
    category: 'private'
  },
  {
    id: 'rbl',
    name: 'RBL Bank',
    shortName: 'RBL',
    logo: '🏛️',
    color: '#dc2626',
    upiHandle: 'rbl',
    netBankingUrl: 'https://www.rblbank.com/',
    isPopular: false,
    category: 'private'
  },

  // Foreign Banks
  {
    id: 'hsbc',
    name: 'HSBC Bank',
    shortName: 'HSBC',
    logo: '🏦',
    color: '#dc2626',
    upiHandle: 'hsbc',
    netBankingUrl: 'https://www.hsbc.co.in/',
    isPopular: false,
    category: 'foreign'
  },
  {
    id: 'sc',
    name: 'Standard Chartered Bank',
    shortName: 'SC',
    logo: '🏛️',
    color: '#1e40af',
    upiHandle: 'scb',
    netBankingUrl: 'https://www.sc.com/in/',
    isPopular: false,
    category: 'foreign'
  },
  {
    id: 'citi',
    name: 'Citibank',
    shortName: 'Citi',
    logo: '🏦',
    color: '#dc2626',
    upiHandle: 'citi',
    netBankingUrl: 'https://www.online.citibank.co.in/',
    isPopular: false,
    category: 'foreign'
  }
];

export class BankingService {
  private static instance: BankingService;
  private accounts: Map<string, BankAccount> = new Map();
  private transactions: Map<string, Transaction> = new Map();

  static getInstance(): BankingService {
    if (!BankingService.instance) {
      BankingService.instance = new BankingService();
    }
    return BankingService.instance;
  }

  // Get all banks
  getAllBanks(): Bank[] {
    return INDIAN_BANKS;
  }

  // Get popular banks
  getPopularBanks(): Bank[] {
    return INDIAN_BANKS.filter(bank => bank.isPopular);
  }

  // Get banks by category
  getBanksByCategory(category: Bank['category']): Bank[] {
    return INDIAN_BANKS.filter(bank => bank.category === category);
  }

  // Search banks
  searchBanks(query: string): Bank[] {
    const lowerQuery = query.toLowerCase();
    return INDIAN_BANKS.filter(bank => 
      bank.name.toLowerCase().includes(lowerQuery) ||
      bank.shortName.toLowerCase().includes(lowerQuery)
    );
  }

  // Get bank by ID
  getBankById(bankId: string): Bank | undefined {
    return INDIAN_BANKS.find(bank => bank.id === bankId);
  }

  // Validate account number format
  validateAccountNumber(accountNumber: string, bankId: string): boolean {
    // Basic validation - in real implementation, each bank has specific formats
    if (accountNumber.length < 9 || accountNumber.length > 18) {
      return false;
    }
    return /^\d+$/.test(accountNumber);
  }

  // Validate IFSC code
  validateIFSC(ifsc: string): boolean {
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    return ifscRegex.test(ifsc);
  }

  // Generate UPI ID
  generateUPIId(accountNumber: string, bankId: string): string {
    const bank = this.getBankById(bankId);
    if (!bank) throw new Error('Invalid bank');
    
    const lastFourDigits = accountNumber.slice(-4);
    return `${lastFourDigits}@${bank.upiHandle}`;
  }

  // Initiate net banking payment
  async initiateNetBankingPayment(bankId: string, amount: number, merchantDetails: any): Promise<string> {
    const bank = this.getBankById(bankId);
    if (!bank) throw new Error('Bank not found');

    // Generate transaction reference
    const transactionRef = this.generateTransactionRef();
    
    // In real implementation, this would redirect to bank's net banking portal
    const paymentUrl = `${bank.netBankingUrl}?amount=${amount}&merchant=${encodeURIComponent(merchantDetails.name)}&ref=${transactionRef}`;
    
    // Simulate opening bank's net banking portal
    window.open(paymentUrl, '_blank');
    
    return transactionRef;
  }

  // Process transaction
  async processTransaction(transactionData: Omit<Transaction, 'id' | 'timestamp' | 'transactionRef'>): Promise<Transaction> {
    const transaction: Transaction = {
      ...transactionData,
      id: Date.now().toString(),
      timestamp: Date.now(),
      transactionRef: this.generateTransactionRef()
    };

    this.transactions.set(transaction.id, transaction);
    
    // Simulate processing delay
    setTimeout(() => {
      // 95% success rate simulation
      const isSuccess = Math.random() > 0.05;
      transaction.status = isSuccess ? 'success' : 'failed';
      this.transactions.set(transaction.id, transaction);
    }, 2000);

    return transaction;
  }

  // Get transaction by reference
  getTransactionByRef(transactionRef: string): Transaction | undefined {
    return Array.from(this.transactions.values()).find(tx => tx.transactionRef === transactionRef);
  }

  // Get all transactions for an account
  getAccountTransactions(accountId: string): Transaction[] {
    return Array.from(this.transactions.values())
      .filter(tx => tx.fromAccount === accountId || tx.toAccount === accountId)
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  // Calculate transaction charges
  calculateCharges(amount: number, method: Transaction['method']): number {
    switch (method) {
      case 'upi':
        return 0; // UPI is free for most transactions
      case 'netbanking':
        return amount > 10000 ? 5 : 0; // ₹5 for transactions above ₹10,000
      case 'card':
        return Math.max(amount * 0.01, 2); // 1% or ₹2, whichever is higher
      case 'wallet':
        return 0;
      default:
        return 0;
    }
  }

  // Generate transaction reference
  private generateTransactionRef(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TXN${timestamp.slice(-6)}${random}`;
  }

  // Get bank statistics
  getBankStats(): {
    totalBanks: number;
    publicBanks: number;
    privateBanks: number;
    foreignBanks: number;
    cooperativeBanks: number;
  } {
    const stats = {
      totalBanks: INDIAN_BANKS.length,
      publicBanks: 0,
      privateBanks: 0,
      foreignBanks: 0,
      cooperativeBanks: 0
    };

    INDIAN_BANKS.forEach(bank => {
      switch (bank.category) {
        case 'public':
          stats.publicBanks++;
          break;
        case 'private':
          stats.privateBanks++;
          break;
        case 'foreign':
          stats.foreignBanks++;
          break;
        case 'cooperative':
          stats.cooperativeBanks++;
          break;
      }
    });

    return stats;
  }

  // Mock account creation (for demo purposes)
  createMockAccount(userId: string, bankId: string): BankAccount {
    const bank = this.getBankById(bankId);
    if (!bank) throw new Error('Bank not found');

    const account: BankAccount = {
      id: `acc_${Date.now()}`,
      bankId,
      accountNumber: this.generateMockAccountNumber(bankId),
      accountType: 'savings',
      balance: Math.floor(Math.random() * 100000) + 10000, // Random balance between 10k-110k
      holderName: 'Demo User',
      ifscCode: this.generateMockIFSC(bankId),
      branchName: 'Main Branch'
    };

    this.accounts.set(account.id, account);
    return account;
  }

  private generateMockAccountNumber(bankId: string): string {
    const prefix = bankId.toUpperCase().substring(0, 3);
    const number = Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
    return `${prefix}${number}`;
  }

  private generateMockIFSC(bankId: string): string {
    const bankCode = bankId.toUpperCase().padEnd(4, 'X').substring(0, 4);
    const branchCode = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return `${bankCode}0${branchCode}`;
  }
}

export default BankingService;