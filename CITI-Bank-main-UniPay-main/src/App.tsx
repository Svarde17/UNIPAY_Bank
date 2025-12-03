import React, { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ErrorBoundary from "./components/common/ErrorBoundary";
import LoadingSpinner from "./components/common/LoadingSpinner";
import SessionTimeoutModal from "./components/security/SessionTimeoutModal";
import FraudAlertBanner from "./components/security/FraudAlertBanner";
import { useSecurity } from "./hooks/useSecurity";

// Critical pages (loaded immediately)
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

// Lazy load non-critical pages
const Transactions = lazy(() => import("./pages/Transactions"));
const NetBanking = lazy(() => import("./pages/NetBanking"));
const About = lazy(() => import("./pages/About"));
const Features = lazy(() => import("./pages/Features"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const EnhancedAnalytics = lazy(() => import("./pages/EnhancedAnalytics"));
const LoansAndCredit = lazy(() => import("./pages/LoansAndCredit"));
const Services = lazy(() => import("./pages/Services"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AIFinancialAdvisor = lazy(() => import("./components/ai/AIFinancialAdvisor"));
const AISecurityDashboard = lazy(() => import("./components/security/AISecurityDashboard"));
const SecurityDashboard = lazy(() => import("./components/security/SecurityDashboard"));
const OTPTest = lazy(() => import("./pages/OTPTest"));

const queryClient = new QueryClient();

const SecurityWrapper = ({ children }: { children: React.ReactNode }) => {
  const {
    sessionWarning,
    fraudAlerts,
    extendSession,
    handleSessionExpiry,
    logSecurityEvent
  } = useSecurity();

  useEffect(() => {
    // Log app initialization
    logSecurityEvent('APP_INIT', { timestamp: new Date() });
  }, [logSecurityEvent]);

  const handleDismissAlert = (alertId: string) => {
    // In production, mark alert as resolved in backend
    console.log('Dismissing alert:', alertId);
  };

  return (
    <>
      {children}
      <SessionTimeoutModal
        isOpen={sessionWarning}
        onExtend={extendSession}
        onLogout={handleSessionExpiry}
      />
      {fraudAlerts.length > 0 && (
        <div className="fixed top-4 right-4 z-50 max-w-md">
          <FraudAlertBanner
            alerts={fraudAlerts}
            onDismiss={handleDismissAlert}
          />
        </div>
      )}
    </>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <SecurityWrapper>
            <Suspense fallback={<LoadingSpinner fullScreen text="Loading UniPay..." />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/transactions" element={<Transactions />} />
                <Route path="/netbanking" element={<NetBanking />} />
                <Route path="/analytics" element={<EnhancedAnalytics />} />
                <Route path="/loans" element={<LoansAndCredit />} />
                <Route path="/services" element={<Services />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin-dashboard" element={<AdminDashboard />} />
                <Route path="/ai-advisor" element={<AIFinancialAdvisor />} />
                <Route path="/ai-security" element={<AISecurityDashboard />} />
                <Route path="/security" element={<SecurityDashboard />} />
                <Route path="/about" element={<About />} />
                <Route path="/features" element={<Features />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/otp-test" element={<OTPTest />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </SecurityWrapper>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
