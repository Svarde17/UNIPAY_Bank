import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, X, Shield, MapPin, Clock } from 'lucide-react';
import { FraudAlert } from '../../types/security';

interface FraudAlertBannerProps {
  alerts: FraudAlert[];
  onDismiss: (alertId: string) => void;
}

const FraudAlertBanner: React.FC<FraudAlertBannerProps> = ({ alerts, onDismiss }) => {
  if (alerts.length === 0) return null;

  const getAlertIcon = (alertType: FraudAlert['alertType']) => {
    switch (alertType) {
      case 'LOCATION_MISMATCH':
        return <MapPin className="h-4 w-4" />;
      case 'VELOCITY_CHECK':
        return <Clock className="h-4 w-4" />;
      case 'DEVICE_CHANGE':
        return <Shield className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getAlertColor = (severity: FraudAlert['severity']) => {
    switch (severity) {
      case 'CRITICAL':
        return 'border-red-500 bg-red-50 text-red-800';
      case 'HIGH':
        return 'border-orange-500 bg-orange-50 text-orange-800';
      case 'MEDIUM':
        return 'border-yellow-500 bg-yellow-50 text-yellow-800';
      default:
        return 'border-blue-500 bg-blue-50 text-blue-800';
    }
  };

  return (
    <div className="space-y-2">
      {alerts.slice(0, 3).map((alert) => (
        <Alert key={alert.id} className={`${getAlertColor(alert.severity)} border-l-4`}>
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-2">
              {getAlertIcon(alert.alertType)}
              <div className="flex-1">
                <AlertDescription className="font-medium">
                  Security Alert - {alert.severity}
                </AlertDescription>
                <AlertDescription className="text-sm mt-1">
                  {alert.message}
                </AlertDescription>
                <AlertDescription className="text-xs mt-1 opacity-75">
                  {new Date(alert.timestamp).toLocaleString()}
                </AlertDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDismiss(alert.id)}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </Alert>
      ))}
      
      {alerts.length > 3 && (
        <Alert className="border-gray-300 bg-gray-50">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            +{alerts.length - 3} more security alerts. Check your security dashboard for details.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default FraudAlertBanner;