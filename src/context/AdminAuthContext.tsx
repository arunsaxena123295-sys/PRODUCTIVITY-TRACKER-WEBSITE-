import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AdminUserPublic } from '../types/admin';

interface AdminAuthContextValue {
  checking: boolean;
  configured: boolean;
  authenticated: boolean;
  admin: AdminUserPublic | null;
  sessionExpiresAt: string | null;
  refreshAuth: () => Promise<boolean>;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [admin, setAdmin] = useState<AdminUserPublic | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/auth/status', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        setAuthenticated(false);
        setAdmin(null);
        return false;
      }
      const data = (await res.json()) as {
        configured?: boolean;
        authenticated?: boolean;
        admin?: AdminUserPublic | null;
        sessionExpiresAt?: string | null;
      };
      setConfigured(Boolean(data.configured));
      setAuthenticated(Boolean(data.authenticated));
      setAdmin(data.admin ?? null);
      setSessionExpiresAt(data.sessionExpiresAt ?? null);
      return Boolean(data.authenticated);
    } catch {
      setAuthenticated(false);
      setAdmin(null);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ identifier, password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          admin?: AdminUserPublic;
          sessionExpiresAt?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error || 'Authentication failed.' };
        }
        setAuthenticated(true);
        setConfigured(true);
        setAdmin(data.admin ?? null);
        setSessionExpiresAt(data.sessionExpiresAt ?? null);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach admin authentication server.' };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } finally {
      setAuthenticated(false);
      setAdmin(null);
      setSessionExpiresAt(null);
    }
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        checking,
        configured,
        authenticated,
        admin,
        sessionExpiresAt,
        refreshAuth,
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
