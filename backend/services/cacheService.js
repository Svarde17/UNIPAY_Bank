class CacheService {
  constructor() {
    this.cache = new Map();
    this.ttl = new Map();
    this.defaultTTL = 300000; // 5 minutes
    
    // Cleanup expired entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  set(key, value, ttl = this.defaultTTL) {
    this.cache.set(key, value);
    this.ttl.set(key, Date.now() + ttl);
    return true;
  }

  get(key) {
    if (!this.cache.has(key)) return null;
    
    const expiry = this.ttl.get(key);
    if (Date.now() > expiry) {
      this.delete(key);
      return null;
    }
    
    return this.cache.get(key);
  }

  delete(key) {
    this.cache.delete(key);
    this.ttl.delete(key);
    return true;
  }

  has(key) {
    if (!this.cache.has(key)) return false;
    
    const expiry = this.ttl.get(key);
    if (Date.now() > expiry) {
      this.delete(key);
      return false;
    }
    
    return true;
  }

  clear() {
    this.cache.clear();
    this.ttl.clear();
  }

  cleanup() {
    const now = Date.now();
    for (const [key, expiry] of this.ttl.entries()) {
      if (now > expiry) {
        this.delete(key);
      }
    }
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: process.memoryUsage()
    };
  }

  // Specific cache methods for UniPay
  cacheUserData(userId, userData, ttl = 600000) { // 10 minutes
    return this.set(`user:${userId}`, userData, ttl);
  }

  getUserData(userId) {
    return this.get(`user:${userId}`);
  }

  cacheTransactions(userId, transactions, ttl = 300000) { // 5 minutes
    return this.set(`transactions:${userId}`, transactions, ttl);
  }

  getTransactions(userId) {
    return this.get(`transactions:${userId}`);
  }

  cacheAnalytics(userId, analytics, ttl = 900000) { // 15 minutes
    return this.set(`analytics:${userId}`, analytics, ttl);
  }

  getAnalytics(userId) {
    return this.get(`analytics:${userId}`);
  }

  cacheFraudScore(transactionId, score, ttl = 3600000) { // 1 hour
    return this.set(`fraud:${transactionId}`, score, ttl);
  }

  getFraudScore(transactionId) {
    return this.get(`fraud:${transactionId}`);
  }
}

module.exports = new CacheService();