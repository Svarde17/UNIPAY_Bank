import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertTriangle, 
  Phone, 
  Mail, 
  Clock, 
  CheckCircle, 
  XCircle,
  User,
  IndianRupee,
  Shield,
  Eye
} from 'lucide-react';
import { VerificationModal } from './VerificationModal';

interface HighRiskTransaction {
  id: string;
  userId: string;
  amount: number;
  status: string;
  createdAt: string;
  userDetails: {
    name: string;
    email: string;
    mobile: string;
  };
  verificationAttempts: number;
  maxAttempts: number;
  verificationDeadline: string;
  assignedTo?: string;
  assignedAdminName?: string;
}

export const HighRiskDashboard: React.FC = () => {
  const [transactions, setTransactions] = useState<HighRiskTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState<HighRiskTransaction | null>(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [adminId] = useState('admin_001');
  const [adminName] = useState('Admin User');

  useEffect(() => {
    fetchPendingTransactions();
    const interval = setInterval(fetchPendingTransactions, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPendingTransactions = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/high-risk/pending');
      const data = await response.json();
      
      if (data.success) {
        setTransactions(data.transactions);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const assignTransaction = async (transactionId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/high-risk/${transactionId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId, adminName })
      });

      if (response.ok) {
        fetchPendingTransactions();
      }
    } catch (error) {
      console.error('Error assigning transaction:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_verification': return 'bg-yellow-100 text-yellow-800';
      case 'under_verification': return 'bg-blue-100 text-blue-800';
      case 'verified': return 'bg-green-100 text-green-800';
      case 'verification_failed': return 'bg-red-100 text-red-800';
      case 'manually_approved': return 'bg-purple-100 text-purple-800';
      case 'rejected': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getUrgencyLevel = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const hoursLeft = (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursLeft < 2) return { level: 'critical', color: 'text-red-600' };
    if (hoursLeft < 6) return { level: 'high', color: 'text-orange-600' };
    if (hoursLeft < 12) return { level: 'medium', color: 'text-yellow-600' };
    return { level: 'low', color: 'text-green-600' };
  };

  const formatTimeLeft = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const hoursLeft = Math.max(0, (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    if (hoursLeft < 1) return `${Math.floor(hoursLeft * 60)}m left`;
    if (hoursLeft < 24) return `${Math.floor(hoursLeft)}h left`;
    return `${Math.floor(hoursLeft / 24)}d left`;
  };

  const pendingTransactions = transactions.filter(t => t.status === 'pending_verification');
  const underVerification = transactions.filter(t => t.status === 'under_verification');
  const completedTransactions = transactions.filter(t => 
    ['verified', 'manually_approved', 'rejected', 'verification_failed'].includes(t.status)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">High-Risk Transaction Verification</h1>
          <p className="text-gray-600">Monitor and verify transactions above ₹50,000</p>
        </div>
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium text-blue-600">Security Dashboard</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingTransactions.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Under Review</p>
                <p className="text-2xl font-bold text-blue-600">{underVerification.length}</p>
              </div>
              <Eye className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{transactions.reduce((sum, t) => sum + t.amount, 0).toLocaleString()}
                </p>
              </div>
              <IndianRupee className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{completedTransactions.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {transactions.some(t => getUrgencyLevel(t.verificationDeadline).level === 'critical') && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Critical:</strong> {transactions.filter(t => getUrgencyLevel(t.verificationDeadline).level === 'critical').length} transaction(s) require immediate attention
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending ({pendingTransactions.length})</TabsTrigger>
          <TabsTrigger value="reviewing">Under Review ({underVerification.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedTransactions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingTransactions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Transactions</h3>
                <p className="text-gray-600">All high-risk transactions have been assigned for verification.</p>
              </CardContent>
            </Card>
          ) : (
            pendingTransactions.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                onAssign={() => assignTransaction(transaction.id)}
                onVerify={() => {
                  setSelectedTransaction(transaction);
                  setShowVerificationModal(true);
                }}
                showAssignButton={true}
                getStatusColor={getStatusColor}
                getUrgencyLevel={getUrgencyLevel}
                formatTimeLeft={formatTimeLeft}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="reviewing" className="space-y-4">
          {underVerification.map((transaction) => (
            <TransactionCard
              key={transaction.id}
              transaction={transaction}
              onVerify={() => {
                setSelectedTransaction(transaction);
                setShowVerificationModal(true);
              }}
              showAssignButton={false}
              getStatusColor={getStatusColor}
              getUrgencyLevel={getUrgencyLevel}
              formatTimeLeft={formatTimeLeft}
            />
          ))}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedTransactions.map((transaction) => (
            <TransactionCard
              key={transaction.id}
              transaction={transaction}
              showAssignButton={false}
              isCompleted={true}
              getStatusColor={getStatusColor}
              getUrgencyLevel={getUrgencyLevel}
              formatTimeLeft={formatTimeLeft}
            />
          ))}
        </TabsContent>
      </Tabs>

      {showVerificationModal && selectedTransaction && (
        <VerificationModal
          transaction={selectedTransaction}
          adminId={adminId}
          onClose={() => {
            setShowVerificationModal(false);
            setSelectedTransaction(null);
            fetchPendingTransactions();
          }}
        />
      )}
    </div>
  );
};

interface TransactionCardProps {
  transaction: HighRiskTransaction;
  onAssign?: () => void;
  onVerify?: () => void;
  showAssignButton: boolean;
  isCompleted?: boolean;
  getStatusColor: (status: string) => string;
  getUrgencyLevel: (deadline: string) => { level: string; color: string };
  formatTimeLeft: (deadline: string) => string;
}

const TransactionCard: React.FC<TransactionCardProps> = ({
  transaction,
  onAssign,
  onVerify,
  showAssignButton,
  isCompleted = false,
  getStatusColor,
  getUrgencyLevel,
  formatTimeLeft
}) => {
  const urgency = getUrgencyLevel(transaction.verificationDeadline);
  
  return (
    <Card className="border-l-4 border-l-yellow-500">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <CardTitle className="text-lg">₹{transaction.amount.toLocaleString()}</CardTitle>
              <p className="text-sm text-gray-600">ID: {transaction.id}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={getStatusColor(transaction.status)}>
              {transaction.status.replace('_', ' ').toUpperCase()}
            </Badge>
            {!isCompleted && (
              <Badge variant="outline" className={urgency.color}>
                {formatTimeLeft(transaction.verificationDeadline)}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center space-x-2">
            <User className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium">{transaction.userDetails.name}</p>
              <p className="text-xs text-gray-600">User ID: {transaction.userId}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Phone className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium">{transaction.userDetails.mobile}</p>
              <p className="text-xs text-gray-600">Mobile</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Mail className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium">{transaction.userDetails.email}</p>
              <p className="text-xs text-gray-600">Email</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-sm">
              Attempts: {transaction.verificationAttempts}/{transaction.maxAttempts}
            </span>
          </div>
          
          {transaction.assignedAdminName && (
            <div className="text-sm text-gray-600">
              Assigned to: <span className="font-medium">{transaction.assignedAdminName}</span>
            </div>
          )}
          
          <div className="text-sm text-gray-600">
            Created: {new Date(transaction.createdAt).toLocaleDateString()}
          </div>
        </div>

        <div className="flex space-x-2">
          {showAssignButton && onAssign && (
            <Button onClick={onAssign} className="flex-1">
              Assign to Me
            </Button>
          )}
          
          {onVerify && !isCompleted && (
            <Button onClick={onVerify} variant="outline" className="flex-1">
              Start Verification
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};