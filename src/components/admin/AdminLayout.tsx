import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AmbientBackground } from '../layout/AmbientBackground';
import { FlowLogo } from '../ui/FlowLogo';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/content', label: 'Website Content', icon: FileText },
  { to: '/admin/features', label: 'Feature Management', icon: Sliders },
  { to: '/admin/analytics', label: 'Activity Analytics', icon: BarChart3 },
  { to: '/admin/ai', label: 'AI Configuration', icon: Sparkles },
  { to: '/admin/settings', label: 'General Settings', icon: Settings },
  { to: '/admin/security', label: 'Security Settings', icon: Lock },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { checking, authenticated, admin, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1200 : false
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  if (checking) {
    return (
      <div className="relative flex min-h-[100dvh] items-center justify-center bg-[#080B16] text-white">
        <AmbientBackground intensity="dashboard" />
        <div className="relative z-10 flex items-center gap-3 glass-card px-5 py-3 text-sm text-[#9299AD]">
          <ShieldCheck className="h-4 w-4 animate-pulse text-[var(--accent-tertiary)]" />
          Verifying admin session...
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const activeNav = ADMIN_NAV.find((n) => n.to === location.pathname) ?? ADMIN_NAV[0];

  const renderLinks = (isCollapsed: boolean, onSelect?: () => void) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
      {!isCollapsed && (
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6d758c]">
          Admin Console
        </p>
      )}
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onSelect}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `touch-btn group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'border border-white/10 bg-white/[0.08] text-white shadow-glow-sm'
                  : 'border border-transparent text-[#9299AD] hover:bg-white/[0.04] hover:text-white'
              } ${isCollapsed ? 'justify-center px-2' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId={onSelect ? 'admin-mob-ind' : 'admin-nav-ind'}
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full"
                    style={{ background: 'var(--gradient-main)' }}
                  />
                )}
                <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-[var(--accent-tertiary)]' : ''}`} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <div className="relative flex min-h-[100dvh] overflow-x-clip text-white">
      <AmbientBackground intensity="dashboard" />

      {/* Tablet/Desktop Sidebar */}
      <aside
        className={`hidden md:flex fixed top-0 left-0 bottom-0 z-40 flex-col border-r border-white/[0.08] bg-[#080B16]/88 backdrop-blur-2xl transition-all duration-300 ${
          collapsed ? 'w-[76px]' : 'w-[254px]'
        }`}
      >
        <div className={`flex h-16 items-center border-b border-white/[0.06] px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link to="/admin/dashboard" className="flex items-center gap-2 min-w-0">
            <FlowLogo compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="touch-btn flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white"
              aria-label="Collapse admin sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="touch-btn mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white"
            aria-label="Expand admin sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {renderLinks(collapsed)}

        <div className="border-t border-white/[0.06] p-3 space-y-2">
          <Link
            to="/"
            className={`touch-btn flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-[#9299AD] transition hover:bg-white/[0.07] hover:text-white ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>View Public Site</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`touch-btn flex w-full items-center gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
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
                <FlowLogo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="touch-btn flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"
                  aria-label="Close admin menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderLinks(false, () => setDrawerOpen(false))}
              <div className="border-t border-white/[0.08] p-3 space-y-2 safe-pb">
                <Link
                  to="/"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-white"
                >
                  <ExternalLink className="h-4 w-4" /> View Public Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2.5 text-xs font-medium text-rose-200"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 flex-col transition-all duration-300 ${
          collapsed ? 'md:pl-[76px]' : 'md:pl-[254px]'
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#080B16]/80 px-3.5 sm:px-6 lg:px-8 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="touch-btn flex md:hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"
              aria-label="Open admin menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-base sm:text-lg font-semibold text-white">
                  {activeNav.label}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Secured
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/admin/security"
              className="touch-btn hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white"
              aria-label="Security logs & notifications"
              title="Security activity"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full gradient-btn text-[11px] font-bold uppercase">
                {(admin?.displayName || admin?.username || 'A').slice(0, 1)}
              </span>
              <span className="hidden sm:inline max-w-[120px] truncate text-xs font-medium text-white">
                {admin?.displayName || admin?.username}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="touch-btn inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 sm:px-3 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};
