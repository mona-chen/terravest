import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import LandingLayout from './layouts/LandingLayout';
import InvestmentCriteria from './pages/InvestmentCriteria';
import Leadership from './pages/Leadership';
import CaseStudies from './pages/CaseStudies';
import News from './pages/News';
import Careers from './pages/Careers';
import { AuthProvider, useAuth } from './portal/contexts/AuthContext';
import { DataProvider } from './portal/contexts/DataContext';
import { NotificationsProvider } from './portal/contexts/NotificationsContext';
import PortalLayout from './portal/components/Layout';
import AdminLayout from './portal/components/AdminLayout';
import LoginPage from './portal/pages/LoginPage';
import RegisterPage from './portal/pages/RegisterPage';
import ForgotPasswordPage from './portal/pages/ForgotPasswordPage';
import ResetPasswordPage from './portal/pages/ResetPasswordPage';
import VerifyEmailPage from './portal/pages/VerifyEmailPage';
import DashboardPage from './portal/pages/DashboardPage';
import PortfolioPage from './portal/pages/PortfolioPage';
import CompanyDetailPage from './portal/pages/CompanyDetailPage';
import InvestmentOpportunitiesPage from './portal/pages/InvestmentOpportunitiesPage';
import CapitalCallsPage from './portal/pages/CapitalCallsPage';
import DocumentsPage from './portal/pages/DocumentsPage';
import TaxDocumentsPage from './portal/pages/TaxDocumentsPage';
import MessagesPage from './portal/pages/MessagesPage';
import NotificationsPage from './portal/pages/NotificationsPage';
import ProfilePage from './portal/pages/ProfilePage';
import SettingsPage from './portal/pages/SettingsPage';
import CompliancePage from './portal/pages/CompliancePage';
import ReportsPage from './portal/pages/ReportsPage';
import AdminDashboardPage from './portal/pages/admin/AdminDashboardPage';
import AdminUsersPage from './portal/pages/admin/UsersPage';
import AdminPortfoliosPage from './portal/pages/admin/PortfoliosPage';
import AdminOpportunitiesPage from './portal/pages/admin/AdminOpportunitiesPage';
import InvestmentRequestsPage from './portal/pages/admin/InvestmentRequestsPage';
import AdminCapitalCallsPage from './portal/pages/admin/AdminCapitalCallsPage';
import PaymentSettingsPage from './portal/pages/admin/PaymentSettingsPage';
import AdminCompaniesPage from './portal/pages/admin/AdminCompaniesPage';
import AuditLogPage from './portal/pages/admin/AuditLogPage';
import AdminMessagesPage from './portal/pages/admin/AdminMessagesPage';
import AdminDocumentsPage from './portal/pages/admin/AdminDocumentsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/portal/login" replace />;
  }
  return <>{children}</>;
}

function RoleRoute({ role, children }: { role: 'ADMIN' | 'INVESTOR'; children: React.ReactNode }) {
  const { user } = useAuth();
  return user?.role === role ? <>{children}</> : <Navigate to={user?.role === 'ADMIN' ? '/portal/admin/dashboard' : '/portal/dashboard'} replace />;
}

function LoginRoute() {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  return isAuthenticated ? <Navigate to={user?.role === 'ADMIN' ? '/portal/admin/dashboard' : '/portal/dashboard'} replace /> : <LoginPage />;
}

function RegistrationRoute() {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  return isAuthenticated ? <Navigate to={user?.role === 'ADMIN' ? '/portal/admin/dashboard' : '/portal/dashboard'} replace /> : <RegisterPage />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingLayout />} />
      <Route path="/investment-criteria" element={<InvestmentCriteria />} />
      <Route path="/leadership" element={<Leadership />} />
      <Route path="/case-studies" element={<CaseStudies />} />
      <Route path="/news" element={<News />} />
      <Route path="/careers" element={<Careers />} />
      <Route
        path="/portal/*"
        element={
          <AuthProvider>
            <NotificationsProvider>
            <DataProvider>
              <PortalRoutes />
            </DataProvider>
            </NotificationsProvider>
          </AuthProvider>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function PortalRoutes() {
  return (
    <Routes>
      <Route path="login" element={<LoginRoute />} />
      <Route path="register" element={<RegistrationRoute />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
      <Route path="reset-password" element={<ResetPasswordPage />} />
      <Route path="verify-email" element={<VerifyEmailPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Outlet />
          </ProtectedRoute>
        }
      >
        <Route element={<RoleRoute role="INVESTOR"><PortalLayout /></RoleRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="portfolio/:companyId" element={<CompanyDetailPage />} />
          <Route path="opportunities" element={<InvestmentOpportunitiesPage />} />
          <Route path="capital-calls" element={<CapitalCallsPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="tax-documents" element={<TaxDocumentsPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="compliance" element={<CompliancePage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
        <Route element={<RoleRoute role="ADMIN"><AdminLayout /></RoleRoute>}>
          <Route path="admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/portfolios" element={<AdminPortfoliosPage />} />
          <Route path="admin/opportunities" element={<AdminOpportunitiesPage />} />
          <Route path="admin/investment-requests" element={<InvestmentRequestsPage />} />
          <Route path="admin/capital-calls" element={<AdminCapitalCallsPage />} />
          <Route path="admin/payment-settings" element={<PaymentSettingsPage />} />
          <Route path="admin/companies" element={<AdminCompaniesPage />} />
          <Route path="admin/audit-log" element={<AuditLogPage />} />
          <Route path="admin/messages" element={<AdminMessagesPage />} />
          <Route path="admin/documents" element={<AdminDocumentsPage />} />
          <Route path="admin/notifications" element={<NotificationsPage />} />
          <Route path="admin/settings" element={<SettingsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
