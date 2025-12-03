const admin = require('firebase-admin');

let db;

const initializeFirebase = () => {
  try {
    const serviceAccount = {
      type: "service_account",
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
      client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
    };

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });

    db = admin.firestore();
    console.log('🔥 Firebase initialized successfully');
  } catch (error) {
    console.error('❌ Firebase initialization failed:', error.message);
  }
};

const getDB = () => {
  if (!db) {
    console.warn('Firebase not initialized, using fallback');
    // Return a mock DB for testing
    return {
      collection: (name) => ({
        doc: (id) => ({
          set: async (data) => {
            console.log(`Mock: Setting ${name}/${id}:`, data);
            const stored = JSON.parse(localStorage.getItem('mockDB') || '{}');
            if (!stored[name]) stored[name] = {};
            stored[name][id] = data;
            localStorage.setItem('mockDB', JSON.stringify(stored));
            return Promise.resolve();
          },
          get: async () => {
            const stored = JSON.parse(localStorage.getItem('mockDB') || '{}');
            const data = stored[name]?.[id];
            return Promise.resolve({
              exists: !!data,
              data: () => data
            });
          },
          update: async (data) => {
            console.log(`Mock: Updating ${name}/${id}:`, data);
            const stored = JSON.parse(localStorage.getItem('mockDB') || '{}');
            if (!stored[name]) stored[name] = {};
            stored[name][id] = { ...stored[name][id], ...data };
            localStorage.setItem('mockDB', JSON.stringify(stored));
            return Promise.resolve();
          }
        }),
        get: async () => {
          const stored = JSON.parse(localStorage.getItem('mockDB') || '{}');
          const docs = Object.entries(stored[name] || {}).map(([id, data]) => ({
            data: () => data
          }));
          return Promise.resolve({ docs });
        },
        where: () => ({ get: async () => Promise.resolve({ docs: [] }) })
      })
    };
  }
  return db;
};

module.exports = {
  initializeFirebase,
  getDB,
  admin
};