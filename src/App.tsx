import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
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

function withDashboard(element: React.ReactNode) {
  return <DashboardLayout>{element}</DashboardLayout>;
}

/**
 * FLOWSPACE opens directly with ZERO authentication, login, or protected routes.
 * Every route is immediately accessible.
 */
export function App() {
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
