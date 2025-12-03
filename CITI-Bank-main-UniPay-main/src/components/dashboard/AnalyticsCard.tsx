
import React, { useState, useEffect, useMemo } from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const AnalyticsCard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const userId = localStorage.getItem('userId');

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }
      
      try {
        const response = await fetch(`http://localhost:5000/api/analytics/${userId}`);
        const result = await response.json();
        if (result.success) {
          setAnalytics(result.analytics);
        }
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAnalytics();
  }, [userId]);

  const chartData = useMemo(() => {
    if (!analytics?.recentTransactions) return [];
    
    const dailyData = analytics.recentTransactions.reduce((acc, tx) => {
      const date = new Date(tx.createdAt);
      const dayKey = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      if (!acc[dayKey]) {
        acc[dayKey] = { name: dayKey, amount: 0, count: 0 };
      }
      
      if (tx.type === 'debit') {
        acc[dayKey].amount += tx.amount;
      }
      acc[dayKey].count += 1;
      return acc;
    }, {});

    return Object.values(dailyData).slice(-7);
  }, [analytics]);
  
  const categoryData = useMemo(() => {
    if (!analytics?.categoryBreakdown) return [];
    
    const colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00'];
    return Object.entries(analytics.categoryBreakdown).map(([category, data], index) => ({
      name: category,
      value: data.amount,
      count: data.count,
      color: colors[index % colors.length]
    }));
  }, [analytics]);
  
  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm h-96">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }
  if (!analytics) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm h-96">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Analytics Data</h3>
          <p className="text-gray-500">Make some transactions to see analytics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Transaction Analytics</h2>
        <div className="text-sm text-gray-600">
          Total: ₹{analytics.totalSpent?.toLocaleString() || 0}
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Chart */}
        <div className="h-64">
          <h3 className="text-sm font-medium mb-3">Daily Spending</h3>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" stroke="#888888" tickLine={false} axisLine={false} />
              <YAxis 
                stroke="#888888" 
                tickLine={false} 
                axisLine={false}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip 
                formatter={(value: number) => [`₹${value}`, 'Amount']}
                contentStyle={{
                  backgroundColor: 'white',
                  borderRadius: '0.5rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area 
                type="monotone" 
                dataKey="amount" 
                stroke="#7c3aed" 
                fillOpacity={1} 
                fill="url(#colorAmount)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        {/* Category Breakdown */}
        <div className="h-64">
          <h3 className="text-sm font-medium mb-3">Category Breakdown</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ₹${value}`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`₹${value}`, 'Spent']} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No category data available
            </div>
          )}
        </div>
      </div>
      
      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{analytics.totalTransactions || 0}</div>
          <div className="text-sm text-gray-600">Total Transactions</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">₹{analytics.totalSpent?.toLocaleString() || 0}</div>
          <div className="text-sm text-gray-600">Total Spent</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600">{analytics.monthlyTransactions || 0}</div>
          <div className="text-sm text-gray-600">This Month</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600">{analytics.successRate || 100}%</div>
          <div className="text-sm text-gray-600">Success Rate</div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsCard;