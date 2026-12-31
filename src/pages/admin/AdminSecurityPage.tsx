import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Laptop, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { AdminActivityLog, AdminSessionPublic } from '../../types/admin';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../components/ui/Toast';

export const AdminSecurityPage: React.FC = () => {
  const { logout } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<AdminSessionPublic[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [sessionTtlHours, setSessionTtlHours] = useState(12);
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOthers, setRevokeOthers] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadSecurity = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/security', { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setSessions(data.sessions || []);
      setLogs(data.recentSecurityLogs || []);
      setSessionTtlHours(data.sessionTtlHours || 12);
      setPasswordUpdatedAt(data.admin?.passwordUpdatedAt || '');
    } catch {
      showToast('Failed to load security settings', { variant: 'error' });
    }
  }, [showToast]);

  useEffect(() => {
    loadSecurity();
  }, [loadSecurity]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', { variant: 'error' });
      return;
    }
    setUpdating(true);
    try {
      const res = await fetch('/api/admin/security/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: revokeOthers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Password update failed');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Admin password updated securely');
      loadSecurity();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', { variant: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const revokeSession = async (id: string) => {
    const res = await fetch(`/api/admin/security/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.loggedOutCurrent) {
        await logout();
        navigate('/admin/login', { replace: true });
        return;
      }
      showToast('Session revoked', { variant: 'info' });
      loadSecurity();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Security Posture Summary */}
      <section className="glass-card p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
          <p className="text-xs text-[#9299AD]">Session Expiration</p>
          <p className="mt-1 font-display text-2xl font-bold text-white">{sessionTtlHours}h</p>
          <p className="text-[11px] text-[#9299AD]">HttpOnly · SameSite=Lax</p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
          <p className="text-xs text-[#9299AD]">Login Attempt Protection</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-300">5 / 15m</p>
          <p className="text-[11px] text-[#9299AD]">Automatic temporary lockout</p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
          <p className="text-xs text-[#9299AD]">Password Updated</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {passwordUpdatedAt ? new Date(passwordUpdatedAt).toLocaleDateString() : '—'}
          </p>
          <p className="text-[11px] text-[#9299AD]">Salted scrypt hash</p>
        </div>
      </section>

      {/* Change Admin Password */}
      <section className="glass-card p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <KeyRound className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Change Admin Password</h2>
            <p className="text-xs text-[#9299AD]">Minimum 8 characters with at least one letter and one number.</p>
          </div>
        </div>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="glass-input"
              required
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="glass-input"
              required
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="glass-input"
              required
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#9299AD] cursor-pointer">
              <input
                type="checkbox"
                checked={revokeOthers}
                onChange={(e) => setRevokeOthers(e.target.checked)}
                className="rounded border-white/20 bg-white/10"
              />
              Sign out other active sessions
            </label>
            <button
              type="submit"
              disabled={updating}
              className="gradient-btn touch-btn rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              {updating ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Active Sessions */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[var(--accent-tertiary)]" />
            Active Sessions ({sessions.length})
          </h3>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={() => revokeSession('others')}
              className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              Revoke Other Sessions
            </button>
          )}
        </div>
        <div className="space-y-2.5">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{s.userAgent}</span>
                  {s.isCurrent && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[#9299AD]">
                  IP: {s.ip} · Expires {new Date(s.expiresAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => revokeSession(s.id)}
                className="touch-btn self-start sm:self-center inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[#9299AD] hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
              >
                {s.isCurrent ? <LogOut className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                {s.isCurrent ? 'Sign Out' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Security Audit Log */}
      <section className="glass-card p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-300" />
          Security Audit Log
        </h3>
        {logs.length > 0 ? (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono text-[10px] text-[var(--accent-tertiary)]">{log.action}</span>{' '}
                  <span className="text-white/90">{log.detail}</span>
                </div>
                <span className="text-[11px] text-[#6d758c]">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#9299AD]">No security events recorded yet.</p>
        )}
      </section>
    </div>
  );
};
