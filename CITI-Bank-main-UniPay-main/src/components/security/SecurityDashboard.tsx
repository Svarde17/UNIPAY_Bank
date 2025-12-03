import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Activity, AlertTriangle, Clock, MapPin, Smartphone } from 'lucide-react';
import SecurityService from '../../services/securityService';
import { SecurityEvent, FraudAlert } from '../../types/security';

const SecurityDashboard: React.FC = () => {
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([]);
  const [activeSessions, setActiveSessions] = useState(0);
  
  const securityService = SecurityService.getInstance();

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (userId) {
      setSecurityEvents(securityService.getSecurityEvents(userId));
      setFraudAlerts(securityService.getFraudAlerts(userId));
      setActiveSessions(securityService.getActiveSessions().length);
    }
  }, []);

  const getEventIcon = (eventType: SecurityEvent['eventType']) => {
    switch (eventType) {
      case 'LOGIN':
        return <Shield className="h-4 w-4 text-green-600" />;
      case 'LOGOUT':
        return <Shield className="h-4 w-4 text-gray-600" />;
      case 'FAILED_LOGIN':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'TRANSACTION':
        return <Activity className="h-4 w-4 text-blue-600" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-orange-600" />;
    }
  };

  const getRiskBadge = (riskScore: number) => {
    if (riskScore >= 80) return <Badge variant="destructive">High Risk</Badge>;
    if (riskScore >= 50) return <Badge variant="secondary">Medium Risk</Badge>;
    return <Badge variant="outline">Low Risk</Badge>;
  };

  const getSeverityBadge = (severity: FraudAlert['severity']) => {
    const variants = {
      CRITICAL: 'destructive',
      HIGH: 'destructive',
      MEDIUM: 'secondary',
      LOW: 'outline'
    } as const;
    
    return <Badge variant={variants[severity]}>{severity}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Security Dashboard</h2>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-green-600" />
          <span className="text-sm text-green-600 font-medium">Account Secure</span>
        </div>
      </div>

      {/* Security Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Sessions</p>
                <p className="text-2xl font-bold">{activeSessions}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Security Alerts</p>
                <p className="text-2xl font-bold">{fraudAlerts.filter(a => !a.resolved).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Security Score</p>
                <p className="text-2xl font-bold text-green-600">95%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="events" className="space-y-4">
        <TabsList>
          <TabsTrigger value="events">Security Events</TabsTrigger>
          <TabsTrigger value="alerts">Fraud Alerts</TabsTrigger>
          <TabsTrigger value="settings">Security Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle>Recent Security Events</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {securityEvents.slice(0, 10).map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getEventIcon(event.eventType)}
                      <div>
                        <p className="font-medium">{event.eventType.replace('_', ' ')}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(event.timestamp).toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {event.deviceFingerprint.platform} • {event.ipAddress}
                        </p>
                      </div>
                    </div>
                    {getRiskBadge(event.riskScore)}
                  </div>
                ))}
                
                {securityEvents.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No security events recorded</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle>Fraud Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {fraudAlerts.map((alert) => (
                  <div key={alert.id} className="flex items-start justify-between p-3 border rounded-lg">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5" />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium">{alert.alertType.replace('_', ' ')}</p>
                          {getSeverityBadge(alert.severity)}
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{alert.message}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(alert.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {!alert.resolved && (
                      <Button size="sm" variant="outline">
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                ))}
                
                {fraudAlerts.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No fraud alerts</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Authentication Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-gray-600">SMS OTP verification</p>
                  </div>
                  <Badge variant="outline" className="text-green-600">Enabled</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Transaction PIN</p>
                    <p className="text-sm text-gray-600">6-digit MPIN for payments</p>
                  </div>
                  <Button size="sm" variant="outline">Change PIN</Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Session Timeout</p>
                    <p className="text-sm text-gray-600">Auto-logout after 15 minutes</p>
                  </div>
                  <Badge variant="outline">15 min</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Transaction Limits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Daily Limit</p>
                    <p className="text-sm text-gray-600">Maximum per day</p>
                  </div>
                  <span className="font-medium">₹1,00,000</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Monthly Limit</p>
                    <p className="text-sm text-gray-600">Maximum per month</p>
                  </div>
                  <span className="font-medium">₹5,00,000</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Single Transaction</p>
                    <p className="text-sm text-gray-600">Maximum per transaction</p>
                  </div>
                  <span className="font-medium">₹50,000</span>
                </div>
                
                <Button className="w-full" variant="outline">
                  Modify Limits
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SecurityDashboard;