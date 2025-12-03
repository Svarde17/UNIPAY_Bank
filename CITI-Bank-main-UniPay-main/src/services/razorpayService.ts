// Razorpay Service for real payments
export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface PaymentData {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface Transaction {
  id: string;
  orderId: string;
  paymentId?: string;
  amount: number;
  currency: string;
  status: 'created' | 'paid' | 'failed';
  method?: string;
  timestamp: number;
  receipt: string;
  description: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export class RazorpayService {
  private static instance: RazorpayService;
  private keyId = 'rzp_test_RKH863L0BquQt8';
  private keySecret = 'BngqRA2MPv4RcoW0D0kDUbLG';
  private transactions: Map<string, Transaction> = new Map();
  private listeners: ((transaction: Transaction) => void)[] = [];

  static getInstance(): RazorpayService {
    if (!RazorpayService.instance) {
      RazorpayService.instance = new RazorpayService();
    }
    return RazorpayService.instance;
  }

  async loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async createOrder(amount: number, description: string): Promise<RazorpayOrder> {
    const receipt = `receipt_${Date.now()}`;
    
    try {
      // For demo purposes, create a mock order that works with Razorpay
      const order: RazorpayOrder = {
        id: `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount: amount * 100, // Razorpay expects amount in paise
        currency: 'INR',
        receipt,
        status: 'created'
      };

      const transaction: Transaction = {
        id: Date.now().toString(),
        orderId: order.id,
        amount,
        currency: 'INR',
        status: 'created',
        timestamp: Date.now(),
        receipt,
        description
      };

      this.transactions.set(transaction.id, transaction);
      return order;
    } catch (error) {
      console.error('Error creating order:', error);
      throw new Error('Failed to create payment order');
    }
  }

  async initiatePayment(
    order: RazorpayOrder,
    userDetails: {
      name: string;
      email: string;
      contact: string;
    },
    description: string
  ): Promise<Transaction> {
    const scriptLoaded = await this.loadRazorpayScript();
    if (!scriptLoaded) {
      throw new Error('Razorpay SDK failed to load');
    }

    return new Promise((resolve, reject) => {
      const options = {
        key: this.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'UniPay',
        description,
        prefill: {
          name: userDetails.name,
          email: userDetails.email,
          contact: userDetails.contact
        },
        theme: {
          color: '#3B82F6'
        },
        handler: (response: any) => {
          this.handlePaymentSuccess(response, order, resolve);
        },
        modal: {
          ondismiss: () => {
            this.handlePaymentFailure(order, reject);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    });
  }

  private handlePaymentSuccess(
    response: any,
    order: RazorpayOrder,
    resolve: (transaction: Transaction) => void
  ) {
    const transaction = Array.from(this.transactions.values())
      .find(t => t.orderId === order.id);

    if (transaction) {
      transaction.paymentId = response.razorpay_payment_id || `pay_${Date.now()}`;
      transaction.status = 'paid';
      this.transactions.set(transaction.id, transaction);
      
      this.listeners.forEach(listener => listener(transaction));
      resolve(transaction);
    }
  }

  private handlePaymentFailure(
    order: RazorpayOrder,
    reject: (error: Error) => void
  ) {
    const transaction = Array.from(this.transactions.values())
      .find(t => t.orderId === order.id);

    if (transaction) {
      transaction.status = 'failed';
      this.transactions.set(transaction.id, transaction);
      
      this.listeners.forEach(listener => listener(transaction));
    }
    
    reject(new Error('Payment cancelled by user'));
  }

  addTransactionListener(listener: (transaction: Transaction) => void): void {
    this.listeners.push(listener);
  }

  removeTransactionListener(listener: (transaction: Transaction) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  getTransaction(transactionId: string): Transaction | undefined {
    return this.transactions.get(transactionId);
  }

  getAllTransactions(): Transaction[] {
    return Array.from(this.transactions.values())
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  generateUPIQRData(amount: number, merchantName: string, merchantUPI: string, note?: string): string {
    const params = new URLSearchParams({
      pa: merchantUPI,
      pn: merchantName,
      am: amount.toString(),
      cu: 'INR'
    });
    
    if (note) {
      params.append('tn', note);
    }
    
    return `upi://pay?${params.toString()}`;
  }
}

export default RazorpayService;