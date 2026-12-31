import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Settings,
  Smile,
  Sparkles,
  Timer,
  User,
  X,
} from 'lucide-react';
import { useFlow } from '../../context/FlowContext';
import { FlowLogo } from '../ui/FlowLogo';
import { AmbientBackground } from './AmbientBackground';
import { ProfileModal } from '../profile/ProfileModal';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.FC<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'MAIN',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'PRODUCTIVITY',
    items: [
      { to: '/tasks', label: 'To-Do List', icon: CheckSquare },
      { to: '/focus', label: 'Focus Mode', icon: Timer },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'PERSONAL GROWTH',
    items: [
      { to: '/mood', label: 'Mood Tracker', icon: Smile },
      { to: '/journal', label: 'Daily Journal', icon: BookOpen },
      { to: '/learning', label: 'What I Learned', icon: GraduationCap },
    ],
  },
  {
    label: 'OTHER',
    items: [
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/ai', label: 'AI Assistant', icon: Sparkles },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your daily command center' },
  '/tasks': { title: 'To-Do List', subtitle: 'Plan and execute what matters most' },
  '/focus': { title: 'Focus Mode', subtitle: 'Protected deep work sessions' },
  '/analytics': { title: 'Analytics', subtitle: 'Honest insights from your real data' },
  '/mood': { title: 'Mood Tracker', subtitle: 'Check in with your daily energy' },
  '/journal': { title: 'Daily Journal', subtitle: 'Reflect with calm and intention' },
  '/learning': { title: 'What I Learned', subtitle: 'Compound your knowledge daily' },
  '/calendar': { title: 'Calendar', subtitle: 'Monthly activity overview' },
  '/ai': { title: 'FLOW AI', subtitle: 'Personal growth assistant' },
  '/profile': { title: 'Profile', subtitle: 'Optional local personalization' },
  '/settings': { title: 'Settings', subtitle: 'Themes, targets, and data backup' },
};

const MOBILE_BOTTOM_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/focus', label: 'Focus', icon: Timer },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/ai', label: 'AI', icon: Sparkles },
];

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, openProfileModal } = useFlow();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const meta = ROUTE_TITLES[location.pathname] ?? {
    title: 'FLOWSPACE',
    subtitle: 'Personal Productivity Workspace',
  };

  const renderSidebarLinks = (isCollapsed: boolean, onItemClick?: () => void) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!isCollapsed && (
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.18em] text-[#6d758c]">
              {group.label}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onItemClick}
                  title={isCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'text-white bg-white/[0.08] border border-white/10 shadow-glow-sm'
                        : 'text-[#9299AD] border border-transparent hover:bg-white/[0.04] hover:text-white'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId={onItemClick ? 'mobile-nav-indicator' : 'sidebar-nav-indicator'}
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full"
                          style={{ background: 'var(--gradient-main)' }}
                        />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? 'text-[var(--accent-tertiary)]' : ''
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="relative flex min-h-screen overflow-x-clip text-white">
      <AmbientBackground intensity="dashboard" />

      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex fixed top-0 left-0 bottom-0 z-40 flex-col border-r border-white/[0.08] bg-[#080B16]/85 backdrop-blur-2xl transition-all duration-300 ${
          collapsed ? 'w-[78px]' : 'w-[258px]'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-white/[0.06] px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/" aria-label="Back to FLOWSPACE landing page">
            <FlowLogo compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] transition hover:bg-white/10 hover:text-white"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] transition hover:bg-white/10 hover:text-white"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {renderSidebarLinks(collapsed)}

        {/* Sidebar Profile footer */}
        <div className="border-t border-white/[0.06] p-3">
          <button
            type="button"
            onClick={openProfileModal}
            className={`flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-left transition hover:bg-white/[0.07] ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {profile?.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.fullName}
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/20"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--accent-primary)]/30 to-[var(--accent-tertiary)]/30">
                <User className="h-4 w-4 text-white" />
              </span>
            )}
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {profile ? profile.fullName : 'Guest Explorer'}
                </p>
                <p className="truncate text-[11px] text-[#9299AD]">
                  {profile ? 'Edit local profile' : 'Create optional profile'}
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-out Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute inset-0 bg-[#05070F]/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-[272px] max-w-[82vw] flex-col border-r border-white/10 bg-[#080B16]/95 backdrop-blur-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
                <Link to="/" onClick={() => setMobileDrawerOpen(false)}>
                  <FlowLogo />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarLinks(false, () => setMobileDrawerOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-[78px]' : 'lg:pl-[258px]'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#080B16]/75 px-4 sm:px-6 lg:px-8 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold text-white sm:text-xl">
                {meta.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-[#9299AD]">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#9299AD] transition hover:bg-white/[0.08] hover:text-white"
            >
              Landing Page
            </Link>
            <button
              type="button"
              onClick={openProfileModal}
              className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium text-white transition hover:border-[var(--accent-primary)]/50 hover:bg-white/[0.09]"
              aria-label={profile ? 'Edit profile' : 'Create profile'}
            >
              {profile?.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.fullName}
                  className="h-6 w-6 rounded-full object-cover ring-1 ring-white/20"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-primary)]/40 to-[var(--accent-tertiary)]/40">
                  <User className="h-3.5 w-3.5" />
                </span>
              )}
              <span className="hidden sm:inline max-w-[130px] truncate">
                {profile ? profile.fullName : 'Create Profile'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Content with smooth route transition */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-7xl"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#080B16]/90 backdrop-blur-xl px-2 py-1.5"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                    isActive
                      ? 'text-[var(--accent-tertiary)]'
                      : 'text-[#9299AD] hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <ProfileModal />
    </div>
  );
};
