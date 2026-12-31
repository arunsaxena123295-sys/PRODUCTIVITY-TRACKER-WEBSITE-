import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, Terminal } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AmbientBackground } from '../../components/layout/AmbientBackground';
import { FlowLogo } from '../../components/ui/FlowLogo';

export const AdminLoginPage: React.FC = () => {
  const { checking, configured, authenticated, login } = useAdminAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!checking && authenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your admin username or email and password.');
      return;
    }
    setSubmitting(true);
    const result = await login(identifier.trim(), password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Invalid credentials.');
      return;
    }
    navigate('/admin/dashboard', { replace: true });
  };

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center px-4 py-10 text-white overflow-hidden">
      <AmbientBackground intensity="landing" />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9299AD] transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to public FLOWSPACE
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-tertiary)]">
            <Lock className="h-3 w-3" /> Private
          </span>
        </div>

        <div className="glass-card-strong border border-white/15 p-6 sm:p-8 shadow-[0_24px_80px_-16px_rgba(99,102,241,0.35)]">
          <div className="mb-6 flex flex-col items-center text-center">
            <FlowLogo className="mb-4" />
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl gradient-btn">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Admin Console</h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[#9299AD]">
              Authorized personnel only. Protected by server-side scrypt hashing & HttpOnly sessions.
            </p>
          </div>

          {!checking && !configured && (
            <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <Terminal className="h-4 w-4 shrink-0" />
                One-time admin setup required
              </div>
              <p className="leading-relaxed text-amber-100/85">
                No admin password is hardcoded in source code. Create your private credentials locally by running:
              </p>
              <code className="block rounded-lg bg-[#080B16]/80 px-3 py-2 font-mono text-[11px] text-cyan-300">
                npm run admin:setup
              </code>
              <p className="text-[11px] text-amber-100/75">
                Or set <code className="bg-black/30 px-1 rounded">ADMIN_EMAIL</code> and{' '}
                <code className="bg-black/30 px-1 rounded">ADMIN_PASSWORD</code> in your server environment.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-identifier"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]"
              >
                Username or Email
              </label>
              <input
                id="admin-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                placeholder="admin or admin@domain.com"
                className="glass-input"
                disabled={submitting}
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your admin password"
                  className="glass-input pr-11"
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="touch-btn absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#9299AD] transition hover:bg-white/10 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="gradient-btn touch-btn w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
            >
              {submitting ? 'Verifying session...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-[#9299AD]">
            Public FLOWSPACE users never need to log in. This gate applies solely to site administration.
          </p>
        </div>
      </motion.div>
    </div>
  );
};
