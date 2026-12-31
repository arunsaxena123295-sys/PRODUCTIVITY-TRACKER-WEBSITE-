import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ADMIN_SESSION_COOKIE,
  SESSION_TTL_MS,
  buildSessionCookie,
  checkAnalyticsRateLimit,
  checkLoginRateLimit,
  clearSessionCookie,
  detectDeviceCategory,
  generateSessionToken,
  hashAnonSession,
  hashPassword,
  hashToken,
  parseCookies,
  recordFailedLogin,
  resetLoginRateLimit,
  sanitizeText,
  summarizeUserAgent,
  validatePasswordStrength,
  verifyPassword,
} from './security';
import { appendActivityLog, readStore, writeStore } from './store';
import { AdminSessionRecord, AdminUserRecord, FeatureConfig, PublicFeatureId, ThemeId } from './types';

function sendJSON(res: ServerResponse, status: number, payload: unknown, extraHeaders?: Record<string, string>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (extraHeaders) {
    Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
  }
  res.end(JSON.stringify(payload));
}

async function readJSONBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 256_000) {
      throw new Error('Request payload too large');
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return {};
  const raw = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(raw || '{}') as Record<string, unknown>;
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isSecureRequest(req: IncomingMessage): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.includes('https')) return true;
  return process.env.NODE_ENV === 'production';
}

function getAuthenticatedSession(
  req: IncomingMessage
): { admin: AdminUserRecord; session: AdminSessionRecord; store: ReturnType<typeof readStore> } | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[ADMIN_SESSION_COOKIE];
  if (!rawToken || rawToken.length < 32) return null;

  const store = readStore();
  const tokenHash = hashToken(rawToken);
  const session = store.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    store.sessions = store.sessions.filter((s) => s.id !== session.id);
    writeStore(store);
    return null;
  }

  const admin = store.adminUsers.find((u) => u.id === session.adminId);
  if (!admin) return null;

  // Slide lastSeenAt gently
  const now = Date.now();
  if (now - new Date(session.lastSeenAt).getTime() > 60_000) {
    session.lastSeenAt = new Date(now).toISOString();
    writeStore(store);
  }

  return { admin, session, store };
}

function parseAnalyticsRange(url: URL): { startMs: number; endMs: number; label: string } {
  const range = url.searchParams.get('range') || '7d';
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();

  if (range === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
    return { startMs: start, endMs: endOfToday, label: 'today' };
  }
  if (range === '30d') {
    return { startMs: endOfToday - 30 * 86_400_000 + 1, endMs: endOfToday, label: '30d' };
  }
  if (range === 'custom') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const startMs = from ? new Date(`${from}T00:00:00`).getTime() : endOfToday - 7 * 86_400_000;
    const endMs = to ? new Date(`${to}T23:59:59.999`).getTime() : endOfToday;
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && startMs <= endMs) {
      return { startMs, endMs, label: 'custom' };
    }
  }
  return { startMs: endOfToday - 7 * 86_400_000 + 1, endMs: endOfToday, label: '7d' };
}

const VALID_THEMES: ThemeId[] = ['nebula', 'aurora', 'solar', 'midnight'];
const VALID_FEATURE_IDS: PublicFeatureId[] = [
  'tasks',
  'focus',
  'mood',
  'journal',
  'learning',
  'analytics',
  'ai',
  'calendar',
];

export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const rawUrl = req.url || '/';
  const url = new URL(rawUrl, 'http://localhost');
  const pathname = url.pathname;
  const method = (req.method || 'GET').toUpperCase();

  // Only handle /api/public/* and /api/admin/* here
  if (!pathname.startsWith('/api/public/') && !pathname.startsWith('/api/admin/')) {
    return false;
  }

  try {
    // =========================================================================
    // PUBLIC CONFIG (read-only, never exposes secrets or private user data)
    // =========================================================================
    if (pathname === '/api/public/config' && method === 'GET') {
      const store = readStore();
      sendJSON(res, 200, {
        content: store.publishedContent,
        contentPublishedAt: store.contentPublishedAt,
        features: [...store.features].sort((a, b) => a.order - b.order),
        settings: {
          maintenanceMode: store.settings.maintenanceMode,
          maintenanceMessage: store.settings.maintenanceMessage,
          websiteTitle: store.settings.websiteTitle,
          defaultTheme: store.settings.defaultTheme,
          analyticsEnabled: store.settings.analyticsEnabled,
        },
        aiEnabled: store.aiConfig.enabled,
      });
      return true;
    }

    // =========================================================================
    // PUBLIC PRIVACY-RESPECTING ANALYTICS INGESTION
    // =========================================================================
    if (pathname === '/api/public/analytics' && method === 'POST') {
      const ip = getClientIp(req);
      if (!checkAnalyticsRateLimit(ip)) {
        sendJSON(res, 429, { error: 'Too many analytics requests' });
        return true;
      }

      const store = readStore();
      if (!store.settings.analyticsEnabled) {
        sendJSON(res, 200, { recorded: false, reason: 'analytics_disabled' });
        return true;
      }

      const body = await readJSONBody(req);
      const eventType = body.eventType;
      if (eventType !== 'visit' && eventType !== 'page_view' && eventType !== 'feature_use') {
        sendJSON(res, 400, { error: 'Invalid eventType' });
        return true;
      }

      const eventPath = sanitizeText(body.path, 120) || '/';
      if (eventPath.startsWith('/admin')) {
        sendJSON(res, 200, { recorded: false });
        return true;
      }

      const featureId = sanitizeText(body.featureId, 40) || undefined;
      const anonId = sanitizeText(body.anonId, 80) || `${ip}:${req.headers['user-agent'] || ''}`;

      store.analyticsEvents.push({
        id: `evt-${crypto.randomUUID()}`,
        eventType,
        path: eventPath.startsWith('/') ? eventPath : `/${eventPath}`,
        featureId,
        deviceCategory: detectDeviceCategory(req.headers['user-agent']),
        anonSessionHash: hashAnonSession(anonId),
        createdAt: new Date().toISOString(),
      });
      writeStore(store);
      sendJSON(res, 200, { recorded: true });
      return true;
    }

    // =========================================================================
    // ADMIN AUTH STATUS
    // =========================================================================
    if (pathname === '/api/admin/auth/status' && method === 'GET') {
      const store = readStore();
      const configured = store.adminUsers.length > 0;
      const auth = getAuthenticatedSession(req);
      sendJSON(res, 200, {
        configured,
        authenticated: Boolean(auth),
        admin: auth
          ? {
              id: auth.admin.id,
              username: auth.admin.username,
              email: auth.admin.email,
              displayName: auth.admin.displayName,
              passwordUpdatedAt: auth.admin.passwordUpdatedAt,
            }
          : null,
        sessionExpiresAt: auth ? auth.session.expiresAt : null,
      });
      return true;
    }

    // =========================================================================
    // ADMIN LOGIN (scrypt + timingSafeEqual + rate limiting + HttpOnly cookie)
    // =========================================================================
    if (pathname === '/api/admin/auth/login' && method === 'POST') {
      const ip = getClientIp(req);
      const body = await readJSONBody(req);
      const identifier = sanitizeText(body.identifier ?? body.username ?? body.email, 120).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      const rateKey = `${ip}:${identifier || 'anon'}`;
      const rate = checkLoginRateLimit(rateKey);
      if (!rate.allowed) {
        sendJSON(
          res,
          429,
          { error: `Too many failed attempts. Please wait ${rate.retryAfterSec}s before trying again.` },
          { 'Retry-After': String(rate.retryAfterSec) }
        );
        return true;
      }

      if (!identifier || !password) {
        sendJSON(res, 400, { error: 'Please enter both username/email and password.' });
        return true;
      }

      const store = readStore();
      if (store.adminUsers.length === 0) {
        sendJSON(res, 503, {
          error:
            'Admin credentials are not configured yet. Run "npm run admin:setup" on the server or set ADMIN_EMAIL and ADMIN_PASSWORD environment variables.',
        });
        return true;
      }

      const admin = store.adminUsers.find(
        (u) => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
      );

      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        const result = recordFailedLogin(rateKey);
        appendActivityLog(store, identifier, 'auth.login_failed', `Failed login attempt from ${ip}`);
        writeStore(store);
        sendJSON(
          res,
          result.locked ? 429 : 401,
          {
            error: result.locked
              ? `Account temporarily locked due to repeated failures. Retry in ${result.retryAfterSec}s.`
              : `Invalid credentials. ${result.remaining} attempt(s) remaining before temporary lockout.`,
          },
          result.locked ? { 'Retry-After': String(result.retryAfterSec) } : undefined
        );
        return true;
      }

      resetLoginRateLimit(rateKey);
      const rawToken = generateSessionToken();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

      store.sessions.push({
        id: `sess-${crypto.randomUUID()}`,
        adminId: admin.id,
        tokenHash: hashToken(rawToken),
        userAgent: summarizeUserAgent(req.headers['user-agent']),
        ip,
        createdAt: now.toISOString(),
        lastSeenAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      });

      appendActivityLog(store, admin.username, 'auth.login', `Signed in from ${summarizeUserAgent(req.headers['user-agent'])}`);
      writeStore(store);

      const cookie = buildSessionCookie(rawToken, SESSION_TTL_MS / 1000, isSecureRequest(req));
      sendJSON(
        res,
        200,
        {
          admin: {
            id: admin.id,
            username: admin.username,
            email: admin.email,
            displayName: admin.displayName,
            passwordUpdatedAt: admin.passwordUpdatedAt,
          },
          sessionExpiresAt: expiresAt.toISOString(),
        },
        { 'Set-Cookie': cookie }
      );
      return true;
    }

    // =========================================================================
    // ADMIN LOGOUT
    // =========================================================================
    if (pathname === '/api/admin/auth/logout' && method === 'POST') {
      const auth = getAuthenticatedSession(req);
      if (auth) {
        auth.store.sessions = auth.store.sessions.filter((s) => s.id !== auth.session.id);
        appendActivityLog(auth.store, auth.admin.username, 'auth.logout', 'Signed out of admin session');
        writeStore(auth.store);
      }
      sendJSON(res, 200, { loggedOut: true }, { 'Set-Cookie': clearSessionCookie(isSecureRequest(req)) });
      return true;
    }

    // =========================================================================
    // ALL ROUTES BELOW REQUIRE VERIFIED SERVER-SIDE ADMIN SESSION
    // =========================================================================
    const auth = getAuthenticatedSession(req);
    if (!auth) {
      sendJSON(res, 401, { error: 'Unauthorized. Please sign in to the admin panel.' });
      return true;
    }

    const { admin, session, store } = auth;

    // OVERVIEW & ANALYTICS
    if ((pathname === '/api/admin/overview' || pathname === '/api/admin/analytics') && method === 'GET') {
      const { startMs, endMs, label } = parseAnalyticsRange(url);
      const events = store.analyticsEvents.filter((e) => {
        const ts = new Date(e.createdAt).getTime();
        return ts >= startMs && ts <= endMs;
      });

      const totalVisits = events.filter((e) => e.eventType === 'visit').length;
      const totalPageViews = events.filter((e) => e.eventType === 'page_view').length;
      const uniqueSessions = new Set(events.map((e) => e.anonSessionHash)).size;

      const pageCounts = new Map<string, number>();
      const featureCounts = new Map<string, number>();
      const deviceCounts: Record<'mobile' | 'tablet' | 'desktop', number> = {
        mobile: 0,
        tablet: 0,
        desktop: 0,
      };
      const dailyMap = new Map<string, { date: string; views: number; visits: number; interactions: number }>();

      events.forEach((e) => {
        const day = e.createdAt.slice(0, 10);
        const bucket = dailyMap.get(day) ?? { date: day, views: 0, visits: 0, interactions: 0 };
        if (e.eventType === 'page_view') {
          bucket.views += 1;
          pageCounts.set(e.path, (pageCounts.get(e.path) ?? 0) + 1);
        } else if (e.eventType === 'visit') {
          bucket.visits += 1;
        } else if (e.eventType === 'feature_use') {
          bucket.interactions += 1;
          if (e.featureId) {
            featureCounts.set(e.featureId, (featureCounts.get(e.featureId) ?? 0) + 1);
          }
        }
        dailyMap.set(day, bucket);
        deviceCounts[e.deviceCategory] = (deviceCounts[e.deviceCategory] ?? 0) + 1;
      });

      const topPages = Array.from(pageCounts.entries())
        .map(([page, views]) => ({ path: page, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 8);

      const featureUsage = Array.from(featureCounts.entries())
        .map(([featureId, count]) => ({ featureId, count }))
        .sort((a, b) => b.count - a.count);

      const trafficSeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

      sendJSON(res, 200, {
        range: label,
        totalVisits,
        totalPageViews,
        uniqueSessions,
        totalFeatureInteractions: events.filter((e) => e.eventType === 'feature_use').length,
        topPages,
        featureUsage,
        deviceCategories: [
          { name: 'Desktop', value: deviceCounts.desktop },
          { name: 'Mobile', value: deviceCounts.mobile },
          { name: 'Tablet', value: deviceCounts.tablet },
        ],
        trafficSeries,
        recentActivity: store.activityLogs.slice(0, 12),
        systemHealth: {
          maintenanceMode: store.settings.maintenanceMode,
          analyticsEnabled: store.settings.analyticsEnabled,
          aiEnabled: store.aiConfig.enabled,
          enabledFeaturesCount: store.features.filter((f) => f.enabled).length,
          totalFeaturesCount: store.features.length,
          activeSessionsCount: store.sessions.length,
        },
      });
      return true;
    }

    // WEBSITE CONTENT MANAGEMENT
    if (pathname === '/api/admin/content' && method === 'GET') {
      sendJSON(res, 200, {
        publishedContent: store.publishedContent,
        draftContent: store.draftContent,
        contentPublishedAt: store.contentPublishedAt,
      });
      return true;
    }

    if (pathname === '/api/admin/content' && method === 'PUT') {
      const body = await readJSONBody(req);
      const rawContent = (body.content ?? {}) as Record<string, unknown>;
      const publish = Boolean(body.publish);

      const rawQuotes = Array.isArray(rawContent.quotes) ? rawContent.quotes : store.draftContent.quotes;
      const sanitizedQuotes = rawQuotes
        .map((q) => {
          const item = q as Record<string, unknown>;
          return {
            text: sanitizeText(item.text, 240),
            author: sanitizeText(item.author, 80) || 'FLOWSPACE',
          };
        })
        .filter((q) => q.text.length > 0)
        .slice(0, 30);

      const nextContent = {
        websiteTitle: sanitizeText(rawContent.websiteTitle, 40) || store.draftContent.websiteTitle,
        tagline: sanitizeText(rawContent.tagline, 120) || store.draftContent.tagline,
        heroHeadingLine1: sanitizeText(rawContent.heroHeadingLine1, 80) || store.draftContent.heroHeadingLine1,
        heroHeadingLine2: sanitizeText(rawContent.heroHeadingLine2, 80) || store.draftContent.heroHeadingLine2,
        heroDescription: sanitizeText(rawContent.heroDescription, 320) || store.draftContent.heroDescription,
        heroPrimaryCta: sanitizeText(rawContent.heroPrimaryCta, 40) || store.draftContent.heroPrimaryCta,
        heroSecondaryCta: sanitizeText(rawContent.heroSecondaryCta, 40) || store.draftContent.heroSecondaryCta,
        finalCtaHeading: sanitizeText(rawContent.finalCtaHeading, 80) || store.draftContent.finalCtaHeading,
        finalCtaHighlight: sanitizeText(rawContent.finalCtaHighlight, 60) || store.draftContent.finalCtaHighlight,
        finalCtaDescription:
          sanitizeText(rawContent.finalCtaDescription, 280) || store.draftContent.finalCtaDescription,
        finalCtaButton: sanitizeText(rawContent.finalCtaButton, 40) || store.draftContent.finalCtaButton,
        footerText: sanitizeText(rawContent.footerText, 180) || store.draftContent.footerText,
        quotes: sanitizedQuotes.length > 0 ? sanitizedQuotes : store.draftContent.quotes,
      };

      store.draftContent = nextContent;
      if (publish) {
        store.publishedContent = structuredClone(nextContent);
        store.contentPublishedAt = new Date().toISOString();
        appendActivityLog(store, admin.username, 'content.published', 'Published updated website content live');
      } else {
        appendActivityLog(store, admin.username, 'content.draft_saved', 'Saved website content draft');
      }
      writeStore(store);

      sendJSON(res, 200, {
        publishedContent: store.publishedContent,
        draftContent: store.draftContent,
        contentPublishedAt: store.contentPublishedAt,
      });
      return true;
    }

    // FEATURE MANAGEMENT
    if (pathname === '/api/admin/features' && method === 'GET') {
      sendJSON(res, 200, {
        features: [...store.features].sort((a, b) => a.order - b.order),
      });
      return true;
    }

    if (pathname === '/api/admin/features' && method === 'PUT') {
      const body = await readJSONBody(req);
      if (!Array.isArray(body.features)) {
        sendJSON(res, 400, { error: 'features array is required' });
        return true;
      }

      const sanitized: FeatureConfig[] = [];
      body.features.forEach((raw, idx) => {
        const item = raw as Record<string, unknown>;
        const id = item.id as PublicFeatureId;
        if (!VALID_FEATURE_IDS.includes(id)) return;
        const existing = store.features.find((f) => f.id === id);
        if (!existing) return;
        sanitized.push({
          id,
          label: sanitizeText(item.label, 50) || existing.label,
          description: sanitizeText(item.description, 220) || existing.description,
          enabled: typeof item.enabled === 'boolean' ? item.enabled : existing.enabled,
          order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : idx,
        });
      });

      if (sanitized.length === 0) {
        sendJSON(res, 400, { error: 'No valid feature entries provided' });
        return true;
      }

      store.features = sanitized.sort((a, b) => a.order - b.order).map((f, idx) => ({ ...f, order: idx }));
      const disabledCount = store.features.filter((f) => !f.enabled).length;
      appendActivityLog(
        store,
        admin.username,
        'features.updated',
        `Updated feature visibility/order (${disabledCount} hidden)`
      );
      writeStore(store);

      sendJSON(res, 200, { features: store.features });
      return true;
    }

    // AI CONFIGURATION (API keys strictly read from server env — never exposed)
    if (pathname === '/api/admin/ai-config' && method === 'GET') {
      sendJSON(res, 200, {
        config: store.aiConfig,
        status: {
          openaiKeySet: Boolean(process.env.OPENAI_API_KEY),
          geminiKeySet: Boolean(process.env.GEMINI_API_KEY),
          activeMode:
            !store.aiConfig.enabled
              ? 'disabled'
              : (store.aiConfig.provider === 'openai' && process.env.OPENAI_API_KEY) ||
                (store.aiConfig.provider === 'auto' && process.env.OPENAI_API_KEY)
              ? 'openai'
              : (store.aiConfig.provider === 'gemini' && process.env.GEMINI_API_KEY) ||
                (store.aiConfig.provider === 'auto' && process.env.GEMINI_API_KEY)
              ? 'gemini'
              : 'demo',
        },
      });
      return true;
    }

    if (pathname === '/api/admin/ai-config' && method === 'PUT') {
      const body = await readJSONBody(req);
      const provider = body.provider;
      if (provider !== 'auto' && provider !== 'openai' && provider !== 'gemini' && provider !== 'demo') {
        sendJSON(res, 400, { error: 'Invalid AI provider' });
        return true;
      }
      store.aiConfig = {
        enabled: typeof body.enabled === 'boolean' ? body.enabled : store.aiConfig.enabled,
        provider,
        openaiModel: sanitizeText(body.openaiModel, 80) || store.aiConfig.openaiModel,
        geminiModel: sanitizeText(body.geminiModel, 80) || store.aiConfig.geminiModel,
        systemInstructions: sanitizeText(body.systemInstructions, 2000) || store.aiConfig.systemInstructions,
      };
      appendActivityLog(
        store,
        admin.username,
        'ai.config_updated',
        `AI ${store.aiConfig.enabled ? 'enabled' : 'disabled'} · provider: ${store.aiConfig.provider}`
      );
      writeStore(store);

      sendJSON(res, 200, {
        config: store.aiConfig,
        status: {
          openaiKeySet: Boolean(process.env.OPENAI_API_KEY),
          geminiKeySet: Boolean(process.env.GEMINI_API_KEY),
        },
      });
      return true;
    }

    // GENERAL SETTINGS
    if (pathname === '/api/admin/settings' && method === 'GET') {
      sendJSON(res, 200, { settings: store.settings });
      return true;
    }

    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const body = await readJSONBody(req);
      const theme = body.defaultTheme as ThemeId;
      store.settings = {
        maintenanceMode:
          typeof body.maintenanceMode === 'boolean' ? body.maintenanceMode : store.settings.maintenanceMode,
        maintenanceMessage:
          sanitizeText(body.maintenanceMessage, 300) || store.settings.maintenanceMessage,
        websiteTitle: sanitizeText(body.websiteTitle, 40) || store.settings.websiteTitle,
        defaultTheme: VALID_THEMES.includes(theme) ? theme : store.settings.defaultTheme,
        analyticsEnabled:
          typeof body.analyticsEnabled === 'boolean' ? body.analyticsEnabled : store.settings.analyticsEnabled,
      };
      // Sync title into published content as well
      store.publishedContent.websiteTitle = store.settings.websiteTitle;
      appendActivityLog(
        store,
        admin.username,
        'settings.updated',
        `Maintenance: ${store.settings.maintenanceMode ? 'ON' : 'OFF'} · Theme: ${store.settings.defaultTheme}`
      );
      writeStore(store);
      sendJSON(res, 200, { settings: store.settings });
      return true;
    }

    // SECURITY SETTINGS
    if (pathname === '/api/admin/security' && method === 'GET') {
      const sessions = store.sessions
        .filter((s) => s.adminId === admin.id)
        .map((s) => ({
          id: s.id,
          userAgent: s.userAgent,
          ip: s.ip,
          createdAt: s.createdAt,
          lastSeenAt: s.lastSeenAt,
          expiresAt: s.expiresAt,
          isCurrent: s.id === session.id,
        }))
        .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

      sendJSON(res, 200, {
        admin: {
          username: admin.username,
          email: admin.email,
          displayName: admin.displayName,
          passwordUpdatedAt: admin.passwordUpdatedAt,
        },
        sessionTtlHours: SESSION_TTL_MS / 3_600_000,
        rateLimit: { maxAttempts: 5, windowMinutes: 15 },
        sessions,
        recentSecurityLogs: store.activityLogs
          .filter((l) => l.action.startsWith('auth.') || l.action.startsWith('security.'))
          .slice(0, 15),
      });
      return true;
    }

    if (pathname === '/api/admin/security/password' && method === 'POST') {
      const body = await readJSONBody(req);
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
      const revokeOthers = Boolean(body.revokeOtherSessions);

      if (!verifyPassword(currentPassword, admin.passwordHash)) {
        sendJSON(res, 401, { error: 'Current password is incorrect.' });
        return true;
      }

      const policyError = validatePasswordStrength(newPassword);
      if (policyError) {
        sendJSON(res, 400, { error: policyError });
        return true;
      }

      if (currentPassword === newPassword) {
        sendJSON(res, 400, { error: 'New password must be different from your current password.' });
        return true;
      }

      admin.passwordHash = hashPassword(newPassword);
      admin.passwordUpdatedAt = new Date().toISOString();

      if (revokeOthers) {
        store.sessions = store.sessions.filter((s) => s.adminId !== admin.id || s.id === session.id);
      }
      appendActivityLog(
        store,
        admin.username,
        'security.password_changed',
        revokeOthers ? 'Updated password and revoked other sessions' : 'Updated admin password'
      );
      writeStore(store);

      sendJSON(res, 200, { updated: true, passwordUpdatedAt: admin.passwordUpdatedAt });
      return true;
    }

    if (pathname.startsWith('/api/admin/security/sessions/') && method === 'DELETE') {
      const targetId = pathname.replace('/api/admin/security/sessions/', '').trim();
      if (targetId === 'others') {
        const before = store.sessions.length;
        store.sessions = store.sessions.filter((s) => s.adminId !== admin.id || s.id === session.id);
        const removed = before - store.sessions.length;
        appendActivityLog(store, admin.username, 'security.sessions_revoked', `Revoked ${removed} other session(s)`);
        writeStore(store);
        sendJSON(res, 200, { revoked: removed });
        return true;
      }
      const target = store.sessions.find((s) => s.id === targetId && s.adminId === admin.id);
      if (!target) {
        sendJSON(res, 404, { error: 'Session not found' });
        return true;
      }
      store.sessions = store.sessions.filter((s) => s.id !== targetId);
      appendActivityLog(store, admin.username, 'security.session_revoked', `Revoked session ${target.userAgent}`);
      writeStore(store);
      const clearedCookie =
        targetId === session.id ? { 'Set-Cookie': clearSessionCookie(isSecureRequest(req)) } : undefined;
      sendJSON(res, 200, { revoked: 1, loggedOutCurrent: targetId === session.id }, clearedCookie);
      return true;
    }

    sendJSON(res, 404, { error: 'API endpoint not found' });
    return true;
  } catch (err) {
    console.error('[FLOWSPACE API Error]', err);
    sendJSON(res, 500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
    return true;
  }
}
