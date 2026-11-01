import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppLayout } from '../components/layout/AppLayout';

// Pages
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ProjectsListPage } from '../pages/projects/ProjectsListPage';
import { ProjectDetailPage } from '../pages/projects/ProjectDetailPage';
import { OrganizationsPage } from '../pages/OrganizationsPage';
import { FormLibraryPage } from '../pages/FormLibraryPage';
import { BillingPage } from '../pages/BillingPage';
import { PublicSurveyPage } from '../pages/PublicSurveyPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { AdminPage } from '../pages/AdminPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-xs text-slate-500">Đang tải Munashi...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public Survey Collection Form Link (for field enumerators & respondents) */}
      <Route path="/forms/:id/fill" element={<PublicSurveyPage />} />
      <Route path="/survey/:id" element={<PublicSurveyPage />} />

      {/* Main Authenticated App Layout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="projects" element={<ProjectsListPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="library" element={<FormLibraryPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="audit" element={<AuditLogsPage />} />
        <Route path="audit-logs" element={<Navigate to="/audit" replace />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};
