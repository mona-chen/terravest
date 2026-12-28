import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import PageBoundary, { PageOutlet } from './components/PageBoundary';
import LandingPage from './landing/LandingPage';
import { AuthProvider, useAuth } from './portal/contexts/AuthContext';
import { DataProvider } from './portal/contexts/DataContext';
import { NotificationsProvider } from './portal/contexts/NotificationsContext';

const InvestmentCriteria = lazy(() => import('./pages/InvestmentCriteria'));
const Leadership = lazy(() => import('./pages/Leadership'));
const CaseStudies = lazy(() => import('./pages/CaseStudies'));
const News = lazy(() => import('./pages/News'));
const Careers = lazy(() => import('./pages/Careers'));
const PortalLayout = lazy(() => import('./portal/components/Layout'));
const AdminLayout = lazy(() => import('./portal/components/AdminLayout'));
const LoginPage = lazy(() => import('./portal/pages/LoginPage'));
const RegisterPage = lazy(() => import('./portal/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./portal/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./portal/pages/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('./portal/pages/VerifyEmailPage'));
const DashboardPage = lazy(() => import('./portal/pages/DashboardPage'));
const PortfolioPage = lazy(() => import('./portal/pages/PortfolioPage'));
const CompanyDetailPage = lazy(() => import('./portal/pages/CompanyDetailPage'));
const InvestmentOpportunitiesPage = lazy(() => import('./portal/pages/InvestmentOpportunitiesPage'));
const CapitalCallsPage = lazy(() => import('./portal/pages/CapitalCallsPage'));
const DocumentsPage = lazy(() => import('./portal/pages/DocumentsPage'));
const TaxDocumentsPage = lazy(() => import('./portal/pages/TaxDocumentsPage'));
const MessagesPage = lazy(() => import('./portal/pages/MessagesPage'));
const NotificationsPage = lazy(() => import('./portal/pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./portal/pages/ProfilePage'));
const SettingsPage = lazy(() => import('./portal/pages/SettingsPage'));
const CompliancePage = lazy(() => import('./portal/pages/CompliancePage'));
const ReportsPage = lazy(() => import('./portal/pages/ReportsPage'));
const AdminDashboardPage = lazy(() => import('./portal/pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./portal/pages/admin/UsersPage'));
const AdminPortfoliosPage = lazy(() => import('./portal/pages/admin/PortfoliosPage'));
const AdminOpportunitiesPage = lazy(() => import('./portal/pages/admin/AdminOpportunitiesPage'));
const InvestmentRequestsPage = lazy(() => import('./portal/pages/admin/InvestmentRequestsPage'));
const AdminCapitalCallsPage = lazy(() => import('./portal/pages/admin/AdminCapitalCallsPage'));
const PaymentSettingsPage = lazy(() => import('./portal/pages/admin/PaymentSettingsPage'));
const AdminCompaniesPage = lazy(() => import('./portal/pages/admin/AdminCompaniesPage'));
const AuditLogPage = lazy(() => import('./portal/pages/admin/AuditLogPage'));
const AdminMessagesPage = lazy(() => import('./portal/pages/admin/AdminMessagesPage'));
const AdminDocumentsPage = lazy(() => import('./portal/pages/admin/AdminDocumentsPage'));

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
    <PageBoundary>
    <Suspense fallback={null}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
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
    </Suspense>
    </PageBoundary>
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
          <Route element={<PageOutlet />}>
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
        </Route>
        <Route element={<RoleRoute role="ADMIN"><AdminLayout /></RoleRoute>}>
          <Route element={<PageOutlet />}>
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
      </Route>
    </Routes>
  );
}

export default App;
