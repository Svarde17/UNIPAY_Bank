// Backend-integrated Razorpay Service
export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
}

export interface Transaction {
  id: string;
  order_id: string;
  payment_id: string;
  amount: number;
  currency: string;
  status: 'success' | 'failed' | 'pending';
  timestamp: string;
  receipt: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export class BackendRazorpayService {
  private static instance: BackendRazorpayService;
  private baseUrl = 'http://localhost:5000/api';
  private keyId = 'rzp_test_RKH863L0BquQt8';
  private listeners: ((transaction: Transaction) => void)[] = [];

  static getInstance(): BackendRazorpayService {
    if (!BackendRazorpayService.instance) {
      BackendRazorpayService.instance = new BackendRazorpayService();
    }
    return BackendRazorpayService.instance;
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

  async createOrder(amount: number, description: string, userId?: string, merchantInfo?: any): Promise<RazorpayOrder> {
    try {
      const response = await fetch(`${this.baseUrl}/razorpay/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          currency: 'INR',
          receipt: `receipt_${Date.now()}`,
          userId,
          merchantInfo,
          notes: {
            description
          }
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create order');
      }

      return data.order;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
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
        order_id: order.id,
        prefill: {
          name: userDetails.name,
          email: userDetails.email,
          contact: userDetails.contact
        },
        theme: {
          color: '#3B82F6'
        },
        handler: async (response: any) => {
          try {
            const transaction = await this.verifyPayment(response, userDetails);
            this.listeners.forEach(listener => listener(transaction));
            resolve(transaction);
          } catch (error) {
            reject(error);
          }
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment cancelled by user'));
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    });
  }

  private async verifyPayment(response: any, userDetails: any): Promise<Transaction> {
    try {
      const verifyResponse = await fetch(`${this.baseUrl}/razorpay/verify-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          user_details: userDetails
        })
      });

      const data = await verifyResponse.json();

      if (!data.success) {
        throw new Error(data.error || 'Payment verification failed');
      }

      return data.transaction;
    } catch (error) {
      console.error('Payment verification error:', error);
      throw error;
    }
  }

  async getTransaction(transactionId: string): Promise<Transaction | null> {
    try {
      const response = await fetch(`${this.baseUrl}/transactions/${transactionId}`);
      const data = await response.json();

      if (!data.success) {
        return null;
      }

      return data.transaction;
    } catch (error) {
      console.error('Error fetching transaction:', error);
      return null;
    }
  }

  async getAllTransactions(): Promise<Transaction[]> {
    try {
      const response = await fetch(`${this.baseUrl}/transactions`);
      const data = await response.json();

      if (!data.success) {
        return [];
      }

      return data.transactions;
    } catch (error) {
      console.error('Error fetching transactions:', error);
      return [];
    }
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

export default BackendRazorpayService;