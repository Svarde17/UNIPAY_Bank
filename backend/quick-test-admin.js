const axios = require('axios');

const BASE_URL = 'http://localhost:5001';
const API_URL = 'http://localhost:5000';

async function testHighRiskAdmin() {
  console.log('🧪 Starting High-Risk Admin Testing...\n');

  try {
    // 1. Create test user
    console.log('1️⃣ Creating test user...');
    const userResponse = await axios.post(`${BASE_URL}/create-test-user`);
    console.log('✅ Test user created:', userResponse.data);
    console.log('');

    // 2. Test normal transaction
    console.log('2️⃣ Testing normal transaction (₹1,000)...');
    const normalTx = await axios.post(`${BASE_URL}/test-high-risk`, {
      amount: 1000,
      userId: 'test_user_001'
    });
    console.log('✅ Normal transaction:', normalTx.data);
    console.log('');

    // 3. Test high-risk transaction
    console.log('3️⃣ Testing high-risk transaction (₹75,000)...');
    try {
      const highRiskTx = await axios.post(`${BASE_URL}/test-high-risk`, {
        amount: 75000,
        userId: 'test_user_001'
      });
      console.log('Response:', highRiskTx.data);
    } catch (error) {
      if (error.response && error.response.status === 403) {
        console.log('🚨 High-risk detected:', error.response.data);
      } else {
        console.log('❌ Error:', error.message);
      }
    }
    console.log('');

    // 4. Test critical transaction
    console.log('4️⃣ Testing critical transaction (₹2,50,000)...');
    try {
      const criticalTx = await axios.post(`${BASE_URL}/test-high-risk`, {
        amount: 250000,
        userId: 'test_user_001'
      });
      console.log('Response:', criticalTx.data);
    } catch (error) {
      if (error.response && error.response.status === 403) {
        console.log('🚨 Critical risk detected:', error.response.data);
      } else {
        console.log('❌ Error:', error.message);
      }
    }
    console.log('');

    console.log('🎯 Admin Testing URLs:');
    console.log('📊 Loan Admin: http://localhost:8080/admin');
    console.log('📈 Analytics: http://localhost:8080/admin-dashboard');
    console.log('🔍 API Docs: Check HIGH_RISK_ADMIN_TESTING.md');
    console.log('');
    console.log('✅ High-Risk Admin Testing Complete!');

  } catch (error) {
    console.log('❌ Testing failed:', error.message);
    console.log('💡 Make sure servers are running:');
    console.log('   - Backend: npm start (port 5000)');
    console.log('   - Frontend: npm run dev (port 8080)');
    console.log('   - Test server: node test-high-risk.js (port 5001)');
  }
}

// Run the test
testHighRiskAdmin();