import crypto from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'flowspace_admin_session';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Password hashing using Node built-in scrypt (memory-hard KDF)
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function hashAnonSession(raw: string): string {
  return crypto.createHash('sha256').update(`flow-anon:${raw}`).digest('hex').slice(0, 24);
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  });
  return out;
}

export function buildSessionCookie(token: string, maxAgeSeconds: number, isSecure: boolean): string {
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(isSecure: boolean): string {
  return buildSessionCookie('', 0, isSecure);
}

export function detectDeviceCategory(userAgent: string | undefined): 'mobile' | 'tablet' | 'desktop' {
  const ua = (userAgent ?? '').toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function summarizeUserAgent(userAgent: string | undefined): string {
  const ua = userAgent ?? '';
  if (!ua) return 'Unknown device';
  const browser = /edg/i.test(ua)
    ? 'Edge'
    : /chrome/i.test(ua)
    ? 'Chrome'
    : /firefox/i.test(ua)
    ? 'Firefox'
    : /safari/i.test(ua)
    ? 'Safari'
    : 'Browser';
  const os = /windows/i.test(ua)
    ? 'Windows'
    : /mac os/i.test(ua)
    ? 'macOS'
    : /iphone|ipad/i.test(ua)
    ? 'iOS'
    : /android/i.test(ua)
    ? 'Android'
    : /linux/i.test(ua)
    ? 'Linux'
    : 'Device';
  return `${browser} · ${os}`;
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

// Rate limiter for login & analytics endpoints
interface RateEntry {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateEntry>();
const analyticsHits = new Map<string, RateEntry>();

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0, remaining: LOGIN_MAX_ATTEMPTS };
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      remaining: 0,
    };
  }
  return { allowed: true, retryAfterSec: 0, remaining: LOGIN_MAX_ATTEMPTS - entry.count };
}

export function recordFailedLogin(key: string): { remaining: number; locked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { remaining: LOGIN_MAX_ATTEMPTS - 1, locked: false, retryAfterSec: 0 };
  }
  entry.count += 1;
  loginAttempts.set(key, entry);
  const locked = entry.count >= LOGIN_MAX_ATTEMPTS;
  return {
    remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - entry.count),
    locked,
    retryAfterSec: locked ? Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) : 0,
  };
}

export function resetLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export function checkAnalyticsRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = analyticsHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    analyticsHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count += 1;
  return true;
}
