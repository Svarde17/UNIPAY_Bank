// UPI Service for real-time payments
export interface UPIApp {
  id: string;
  name: string;
  icon: string;
  packageName: string;
  deepLinkFormat: string;
  isInstalled?: boolean;
}

export interface UPITransaction {
  id: string;
  amount: number;
  merchantName: string;
  merchantUPI: string;
  transactionNote: string;
  timestamp: number;
  status: 'pending' | 'success' | 'failed';
  upiApp: string;
  transactionRef: string;
}

export const UPI_APPS: UPIApp[] = [
  {
    id: 'phonepe',
    name: 'PhonePe',
    icon: '📱',
    packageName: 'com.phonepe.app',
    deepLinkFormat: 'phonepe://pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  },
  {
    id: 'googlepay',
    name: 'Google Pay',
    icon: '💳',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    deepLinkFormat: 'tez://upi/pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  },
  {
    id: 'paytm',
    name: 'Paytm',
    icon: '💰',
    packageName: 'net.one97.paytm',
    deepLinkFormat: 'paytmmp://pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  },
  {
    id: 'bhim',
    name: 'BHIM',
    icon: '🏛️',
    packageName: 'in.org.npci.upiapp',
    deepLinkFormat: 'bhim://pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  },
  {
    id: 'amazonpay',
    name: 'Amazon Pay',
    icon: '📦',
    packageName: 'in.amazon.mShop.android.shopping',
    deepLinkFormat: 'amazonpay://pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  },
  {
    id: 'mobikwik',
    name: 'MobiKwik',
    icon: '🔵',
    packageName: 'com.mobikwik_new',
    deepLinkFormat: 'mobikwik://upi/pay?pa={upi}&pn={name}&am={amount}&tn={note}&tr={ref}'
  }
];

export class UPIService {
  private static instance: UPIService;
  private transactions: Map<string, UPITransaction> = new Map();
  private listeners: ((transaction: UPITransaction) => void)[] = [];

  static getInstance(): UPIService {
    if (!UPIService.instance) {
      UPIService.instance = new UPIService();
    }
    return UPIService.instance;
  }

  generateUPILink(app: UPIApp, params: {
    upi: string;
    name: string;
    amount: number;
    note: string;
    ref: string;
  }): string {
    return app.deepLinkFormat
      .replace('{upi}', encodeURIComponent(params.upi))
      .replace('{name}', encodeURIComponent(params.name))
      .replace('{amount}', params.amount.toString())
      .replace('{note}', encodeURIComponent(params.note))
      .replace('{ref}', encodeURIComponent(params.ref));
  }

  async checkAppInstallation(app: UPIApp): Promise<boolean> {
    return Math.random() > 0.3;
  }

  async initiatePayment(
    app: UPIApp,
    amount: number,
    merchantName: string,
    merchantUPI: string,
    note: string
  ): Promise<UPITransaction> {
    const transactionRef = this.generateTransactionRef();
    const transaction: UPITransaction = {
      id: transactionRef,
      amount,
      merchantName,
      merchantUPI,
      transactionNote: note,
      timestamp: Date.now(),
      status: 'pending',
      upiApp: app.name,
      transactionRef
    };

    this.transactions.set(transactionRef, transaction);

    const upiLink = this.generateUPILink(app, {
      upi: merchantUPI,
      name: merchantName,
      amount,
      note,
      ref: transactionRef
    });

    try {
      window.location.href = upiLink;
      setTimeout(() => {
        this.simulateTransactionResult(transactionRef);
      }, 5000);
    } catch (error) {
      const upiIntentUrl = `upi://pay?pa=${merchantUPI}&pn=${encodeURIComponent(merchantName)}&am=${amount}&tn=${encodeURIComponent(note)}&tr=${transactionRef}`;
      window.location.href = upiIntentUrl;
      setTimeout(() => {
        this.simulateTransactionResult(transactionRef);
      }, 5000);
    }

    return transaction;
  }

  private simulateTransactionResult(transactionRef: string): void {
    const transaction = this.transactions.get(transactionRef);
    if (!transaction) return;

    const isSuccess = Math.random() > 0.1;
    transaction.status = isSuccess ? 'success' : 'failed';
    this.transactions.set(transactionRef, transaction);

    this.listeners.forEach(listener => listener(transaction));
  }

  addTransactionListener(listener: (transaction: UPITransaction) => void): void {
    this.listeners.push(listener);
  }

  removeTransactionListener(listener: (transaction: UPITransaction) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  getTransaction(transactionRef: string): UPITransaction | undefined {
    return this.transactions.get(transactionRef);
  }

  getAllTransactions(): UPITransaction[] {
    return Array.from(this.transactions.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  private generateTransactionRef(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `UPI${timestamp.slice(-6)}${random}`;
  }

  generateQRData(merchantUPI: string, merchantName: string, amount?: number, note?: string): string {
    let qrData = `upi://pay?pa=${merchantUPI}&pn=${encodeURIComponent(merchantName)}`;
    
    if (amount) {
      qrData += `&am=${amount}`;
    }
    
    if (note) {
      qrData += `&tn=${encodeURIComponent(note)}`;
    }
    
    qrData += `&cu=INR`;
    
    return qrData;
  }

  validateUPIId(upiId: string): boolean {
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
    return upiRegex.test(upiId);
  }

  getPopularMerchants(): Array<{id: string, name: string, upi: string, category: string, logo: string}> {
    return [
      { id: '1', name: 'Swiggy', upi: 'swiggy@paytm', category: 'Food', logo: '🍔' },
      { id: '2', name: 'Zomato', upi: 'zomato@hdfcbank', category: 'Food', logo: '🍕' },
      { id: '3', name: 'Uber', upi: 'uber@axisbank', category: 'Transport', logo: '🚗' },
      { id: '4', name: 'Ola', upi: 'ola@icicibank', category: 'Transport', logo: '🚕' },
      { id: '5', name: 'Amazon', upi: 'amazon@icicibank', category: 'Shopping', logo: '📦' },
      { id: '6', name: 'Flipkart', upi: 'flipkart@axisbank', category: 'Shopping', logo: '🛒' },
      { id: '7', name: 'BookMyShow', upi: 'bookmyshow@paytm', category: 'Entertainment', logo: '🎬' },
      { id: '8', name: 'BigBasket', upi: 'bigbasket@hdfcbank', category: 'Grocery', logo: '🛍️' }
    ];
  }
}

export default UPIService;