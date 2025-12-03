import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Brain, TrendingUp, PieChart, Shield, Sparkles, Loader2 } from 'lucide-react';

const AIFinancialAdvisor = () => {
  const [activeTab, setActiveTab] = useState('advisor');
  const [loading, setLoading] = useState(false);
  const [advisorQuery, setAdvisorQuery] = useState('');
  const [advisorResponse, setAdvisorResponse] = useState('');
  const [expenseAnalysis, setExpenseAnalysis] = useState(null);
  const [investmentRecs, setInvestmentRecs] = useState(null);

  const getFinancialAdvice = async () => {
    if (!advisorQuery.trim()) return;
    
    setLoading(true);
    try {
      const userId = localStorage.getItem('userId');
      const response = await fetch('http://localhost:5000/api/ai-features/financial-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId,
          query: advisorQuery
        })
      });
      
      const data = await response.json();
      if (data.success) {
        setAdvisorResponse(data.advice);
      }
    } catch (error) {
      console.error('Financial advisor error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getExpenseAnalysis = async () => {
    setLoading(true);
    try {
      const userId = localStorage.getItem('userId');
      const response = await fetch('http://localhost:5000/api/ai-features/expense-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId })
      });
      
      const data = await response.json();
      if (data.success) {
        setExpenseAnalysis(data);
      }
    } catch (error) {
      console.error('Expense analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Brain className="h-8 w-8 text-purple-600" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            UniPay AI Financial Advisor
          </h1>
          <Sparkles className="h-6 w-6 text-yellow-500" />
        </div>
        <p className="text-gray-600">Powered by Google Gemini 2.5 Pro</p>
      </div>

      <div className="flex justify-center space-x-1 bg-gray-100 p-1 rounded-lg">
        <Button
          variant={activeTab === 'advisor' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('advisor')}
          className="flex items-center gap-2"
        >
          <Brain className="h-4 w-4" />
          AI Advisor
        </Button>
        <Button
          variant={activeTab === 'analysis' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('analysis')}
          className="flex items-center gap-2"
        >
          <PieChart className="h-4 w-4" />
          Expense Analysis
        </Button>
      </div>

      {activeTab === 'advisor' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              Ask Your AI Financial Advisor
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="e.g., How should I plan for retirement? What's the best investment strategy?"
              value={advisorQuery}
              onChange={(e) => setAdvisorQuery(e.target.value)}
              rows={3}
            />
            
            <Button 
              onClick={getFinancialAdvice}
              disabled={loading || !advisorQuery.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  AI is thinking...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Get AI Advice
                </>
              )}
            </Button>

            {advisorResponse && (
              <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border">
                <h3 className="font-semibold text-purple-800 mb-2">AI Response:</h3>
                <div className="text-gray-700 whitespace-pre-wrap">{advisorResponse}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'analysis' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-green-600" />
              AI Expense Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={getExpenseAnalysis}
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-600 to-teal-600"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Analyzing...
                </>
              ) : (
                <>
                  <PieChart className="h-4 w-4 mr-2" />
                  Analyze My Spending
                </>
              )}
            </Button>

            {expenseAnalysis && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-600">₹{expenseAnalysis.totalSpent?.toLocaleString()}</div>
                    <div className="text-sm text-blue-800">Total Spent</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-600">{expenseAnalysis.transactionCount}</div>
                    <div className="text-sm text-green-800">Transactions</div>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg text-center">
                    <div className="text-2xl font-bold text-purple-600">30</div>
                    <div className="text-sm text-purple-800">Days</div>
                  </div>
                </div>

                <div className="p-4 bg-gradient-to-r from-green-50 to-teal-50 rounded-lg border">
                  <h3 className="font-semibold text-green-800 mb-2">AI Analysis:</h3>
                  <div className="text-gray-700 whitespace-pre-wrap">{expenseAnalysis.analysis}</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="text-center">
        <Badge variant="outline" className="bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800">
          <Sparkles className="h-3 w-3 mr-1" />
          Powered by Google Gemini 2.5 Pro AI
        </Badge>
      </div>
    </div>
  );
};

export default AIFinancialAdvisor;