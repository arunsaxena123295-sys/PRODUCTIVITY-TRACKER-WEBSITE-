import React, { useEffect, useMemo, useState } from 'react';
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
  PauseCircle,
  Settings,
  Smile,
  Sparkles,
  Timer,
  User,
  X,
} from 'lucide-react';
import { useFlow } from '../../context/FlowContext';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { PublicFeatureId } from '../../types/admin';
import { FlowLogo } from '../ui/FlowLogo';
import { AmbientBackground } from './AmbientBackground';
import { ProfileModal } from '../profile/ProfileModal';

interface NavItemDef {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  featureId?: PublicFeatureId;
}

interface NavGroup {
  label: string;
  items: NavItemDef[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'MAIN',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'PRODUCTIVITY',
    items: [
      { to: '/tasks', label: 'To-Do List', icon: CheckSquare, featureId: 'tasks' },
      { to: '/focus', label: 'Focus Mode', icon: Timer, featureId: 'focus' },
      { to: '/analytics', label: 'Analytics', icon: BarChart3, featureId: 'analytics' },
    ],
  },
  {
    label: 'PERSONAL GROWTH',
    items: [
      { to: '/mood', label: 'Mood Tracker', icon: Smile, featureId: 'mood' },
      { to: '/journal', label: 'Daily Journal', icon: BookOpen, featureId: 'journal' },
      { to: '/learning', label: 'What I Learned', icon: GraduationCap, featureId: 'learning' },
    ],
  },
  {
    label: 'OTHER',
    items: [
      { to: '/calendar', label: 'Calendar', icon: CalendarDays, featureId: 'calendar' },
      { to: '/ai', label: 'AI Assistant', icon: Sparkles, featureId: 'ai' },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string; featureId?: PublicFeatureId }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your daily command center' },
  '/tasks': { title: 'To-Do List', subtitle: 'Plan and execute what matters most', featureId: 'tasks' },
  '/focus': { title: 'Focus Mode', subtitle: 'Protected deep work sessions', featureId: 'focus' },
  '/analytics': { title: 'Analytics', subtitle: 'Honest insights from your real data', featureId: 'analytics' },
  '/mood': { title: 'Mood Tracker', subtitle: 'Check in with your daily energy', featureId: 'mood' },
  '/journal': { title: 'Daily Journal', subtitle: 'Reflect with calm and intention', featureId: 'journal' },
  '/learning': { title: 'What I Learned', subtitle: 'Compound your knowledge daily', featureId: 'learning' },
  '/calendar': { title: 'Calendar', subtitle: 'Monthly activity overview', featureId: 'calendar' },
  '/ai': { title: 'FLOW AI', subtitle: 'Personal growth assistant', featureId: 'ai' },
  '/profile': { title: 'Profile', subtitle: 'Optional local personalization' },
  '/settings': { title: 'Settings', subtitle: 'Themes, targets, and data backup' },
};

const MOBILE_BOTTOM_NAV: Array<{
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  featureId?: PublicFeatureId;
}> = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, featureId: 'tasks' },
  { to: '/focus', label: 'Focus', icon: Timer, featureId: 'focus' },
  { to: '/journal', label: 'Journal', icon: BookOpen, featureId: 'journal' },
  { to: '/ai', label: 'AI', icon: Sparkles, featureId: 'ai' },
];

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, openProfileModal } = useFlow();
  const { isFeatureEnabled, settings, features } = usePublicConfig();
  const location = useLocation();

  // Tablet defaults to compact collapsed sidebar rail, desktop starts expanded
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1200 : false
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling when mobile drawer is open + ESC key to close
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileDrawerOpen]);

  const meta = ROUTE_TITLES[location.pathname] ?? {
    title: settings.websiteTitle || 'FLOWSPACE',
    subtitle: 'Personal Productivity Workspace',
  };

  const currentFeatureDisabled = meta.featureId ? !isFeatureEnabled(meta.featureId) : false;

  const visibleNavGroups = useMemo(() => {
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => !item.featureId || isFeatureEnabled(item.featureId))
        .map((item) => {
          if (!item.featureId) return item;
          const custom = features.find((f) => f.id === item.featureId);
          return custom ? { ...item, label: custom.label } : item;
        }),
    })).filter((g) => g.items.length > 0);
  }, [isFeatureEnabled, features]);

  const visibleBottomNav = useMemo(
    () => MOBILE_BOTTOM_NAV.filter((item) => !item.featureId || isFeatureEnabled(item.featureId)),
    [isFeatureEnabled]
  );

  const renderSidebarLinks = (isCollapsed: boolean, onItemClick?: () => void) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {visibleNavGroups.map((group) => (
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
                    `touch-btn group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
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
    <div className="relative flex min-h-[100dvh] overflow-x-clip text-white">
      <AmbientBackground intensity="dashboard" />

      {/* Tablet & Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex fixed top-0 left-0 bottom-0 z-40 flex-col border-r border-white/[0.08] bg-[#080B16]/85 backdrop-blur-2xl transition-all duration-300 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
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
              className="touch-btn flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] transition hover:bg-white/10 hover:text-white"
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
            className="touch-btn mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] transition hover:bg-white/10 hover:text-white"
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
            className={`touch-btn flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-left transition hover:bg-white/[0.07] ${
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

      {/* Mobile Slide-out Drawer (< 768px) */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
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
              className="relative z-10 flex h-[100dvh] w-[280px] max-w-[84vw] flex-col border-r border-white/10 bg-[#080B16]/95 backdrop-blur-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
                <Link to="/" onClick={() => setMobileDrawerOpen(false)}>
                  <FlowLogo />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="touch-btn flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarLinks(false, () => setMobileDrawerOpen(false))}
              <div className="border-t border-white/[0.08] p-3 safe-pb">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openProfileModal();
                  }}
                  className="touch-btn flex w-full items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5 text-left"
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
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {profile ? profile.fullName : 'Guest Explorer'}
                    </p>
                    <p className="truncate text-[11px] text-[#9299AD]">
                      {profile ? 'Edit local profile' : 'Create optional profile'}
                    </p>
                  </div>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 flex-col transition-all duration-300 ${
          collapsed ? 'md:pl-[76px]' : 'md:pl-[252px]'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#080B16]/80 px-3.5 sm:px-6 lg:px-8 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMobileDrawerOpen((v) => !v)}
              className="touch-btn flex md:hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white"
              aria-label="Open navigation menu"
            >
              {mobileDrawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </motion.button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base sm:text-lg md:text-xl font-semibold text-white">
                {meta.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-[#9299AD]">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#9299AD] transition hover:bg-white/[0.08] hover:text-white"
            >
              Landing
            </Link>
            <button
              type="button"
              onClick={openProfileModal}
              className="touch-btn flex h-9 sm:h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-2 sm:px-3.5 text-xs sm:text-sm font-medium text-white transition hover:border-[var(--accent-primary)]/50 hover:bg-white/[0.09]"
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
              <span className="hidden sm:inline max-w-[120px] truncate">
                {profile ? profile.fullName : 'Profile'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Content with smooth route transition */}
        <main className="flex-1 px-3.5 py-5 pb-24 sm:px-6 sm:py-6 md:pb-10 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[1440px]"
            >
              {currentFeatureDisabled ? (
                <div className="glass-card-strong mx-auto max-w-lg p-6 sm:p-10 text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/10 text-amber-300">
                    <PauseCircle className="h-6 w-6" />
                  </div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    {meta.title} is temporarily paused
                  </h2>
                  <p className="mt-2 text-sm text-[#9299AD]">
                    This module is currently hidden by the site administrator. None of your saved data in this browser has been removed.
                  </p>
                  <Link
                    to="/dashboard"
                    className="gradient-btn mt-5 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold"
                  >
                    Return to Dashboard
                  </Link>
                </div>
              ) : (
                children
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#080B16]/92 backdrop-blur-xl px-1 pt-1.5 safe-pb"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {visibleBottomNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `touch-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium transition ${
                    isActive
                      ? 'text-[var(--accent-tertiary)]'
                      : 'text-[#9299AD] hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[60px]">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <ProfileModal />
    </div>
  );
};
