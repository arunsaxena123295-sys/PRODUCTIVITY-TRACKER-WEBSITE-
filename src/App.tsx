import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { MaintenancePage } from './components/layout/MaintenancePage';
import { DashboardHome } from './pages/DashboardHome';
import { TasksPage } from './pages/TasksPage';
import { FocusPage } from './pages/FocusPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { MoodPage } from './pages/MoodPage';
import { JournalPage } from './pages/JournalPage';
import { LearningPage } from './pages/LearningPage';
import { CalendarPage } from './pages/CalendarPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { usePublicConfig } from './context/PublicConfigContext';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminFeaturesPage } from './pages/admin/AdminFeaturesPage';
import { AdminAIPage } from './pages/admin/AdminAIPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminSecurityPage } from './pages/admin/AdminSecurityPage';

function withDashboard(element: React.ReactNode) {
  return <DashboardLayout>{element}</DashboardLayout>;
}

function withAdmin(element: React.ReactNode) {
  return <AdminLayout>{element}</AdminLayout>;
}

/**
 * PUBLIC WEBSITE:
 *   - ZERO login, signup, password, or protected routes.
 *   - Opens immediately for all visitors (except maintenance mode when enabled by admin).
 *
 * PRIVATE ADMIN PANEL (/admin/*):
 *   - Completely separate authentication powered by server-side scrypt hashing,
 *     HttpOnly session cookies, rate limiting, and protected backend APIs.
 */
export function App() {
  const { settings } = usePublicConfig();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <AdminAuthProvider>
        <Routes>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={withAdmin(<AdminOverviewPage mode="overview" />)} />
          <Route path="/admin/content" element={withAdmin(<AdminContentPage />)} />
          <Route path="/admin/features" element={withAdmin(<AdminFeaturesPage />)} />
          <Route path="/admin/analytics" element={withAdmin(<AdminOverviewPage mode="analytics" />)} />
          <Route path="/admin/ai" element={withAdmin(<AdminAIPage />)} />
          <Route path="/admin/settings" element={withAdmin(<AdminSettingsPage />)} />
          <Route path="/admin/security" element={withAdmin(<AdminSecurityPage />)} />
          <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </AdminAuthProvider>
    );
  }

  // Maintenance mode affects public visitors while keeping /admin fully accessible
  if (settings.maintenanceMode) {
    return (
      <MaintenancePage
        title={settings.websiteTitle || 'FLOWSPACE'}
        message={settings.maintenanceMessage}
      />
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={withDashboard(<DashboardHome />)} />
      <Route path="/tasks" element={withDashboard(<TasksPage />)} />
      <Route path="/focus" element={withDashboard(<FocusPage />)} />
      <Route path="/analytics" element={withDashboard(<AnalyticsPage />)} />
      <Route path="/mood" element={withDashboard(<MoodPage />)} />
      <Route path="/journal" element={withDashboard(<JournalPage />)} />
      <Route path="/learning" element={withDashboard(<LearningPage />)} />
      <Route path="/calendar" element={withDashboard(<CalendarPage />)} />
      <Route path="/ai" element={withDashboard(<AIAssistantPage />)} />
      <Route path="/profile" element={withDashboard(<ProfilePage />)} />
      <Route path="/settings" element={withDashboard(<SettingsPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
