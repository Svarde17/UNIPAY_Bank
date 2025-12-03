import React from 'react';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import RealTimeAnalytics from '@/components/analytics/RealTimeAnalytics';
import { BarChart3 } from 'lucide-react';

const Analytics: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      
      <div className="container py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Real-Time Analytics</h1>
          </div>
          <p className="text-gray-600">
            Comprehensive insights into your spending patterns, savings goals, and financial trends
          </p>
        </div>
        
        <RealTimeAnalytics />
      </div>
    </div>
  );
};

export default Analytics;