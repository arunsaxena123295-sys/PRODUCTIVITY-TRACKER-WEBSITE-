import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './security';
import {
  AIConfig,
  FeatureConfig,
  GeneralSettings,
  ServerStoreData,
  WebsiteContent,
} from './types';

export const STORE_FILE_PATH = path.resolve(process.cwd(), 'server', 'data', 'store.json');

export const DEFAULT_CONTENT: WebsiteContent = {
  websiteTitle: 'FLOWSPACE',
  tagline: 'Plan Your Day. Build Your Future.',
  heroHeadingLine1: 'Design Your Days.',
  heroHeadingLine2: 'Transform Your Future.',
  heroDescription:
    'One intelligent space to organize your thoughts, manage your time, build consistency, and become a better version of yourself.',
  heroPrimaryCta: 'Create Your Profile',
  heroSecondaryCta: 'Explore Features',
  finalCtaHeading: 'Your Growth Starts With',
  finalCtaHighlight: 'One Small Step.',
  finalCtaDescription:
    'Open your personal workspace immediately. No account walls, no passwords—just clarity, focus, and steady progress.',
  finalCtaButton: 'Explore Your Dashboard',
  footerText: 'Plan Your Day. Build Your Future. · Local-first personal productivity workspace.',
  quotes: [
    {
      text: 'Small, intentional actions repeated daily compound into extraordinary transformation.',
      author: 'FLOWSPACE Daily',
    },
    {
      text: 'You do not rise to the level of your goals. You fall to the level of your systems.',
      author: 'James Clear',
    },
    {
      text: 'Focus is a matter of deciding what things you are not going to do.',
      author: 'John Carmack',
    },
    {
      text: 'One hour of deep, uninterrupted focus outperforms an entire day of scattered effort.',
      author: 'Cal Newport',
    },
    {
      text: 'Reflection turns experience into insight. Insight turns effort into growth.',
      author: 'FLOWSPACE Daily',
    },
  ],
};

export const DEFAULT_FEATURES: FeatureConfig[] = [
  {
    id: 'tasks',
    label: 'Smart To-Do List',
    description: 'Prioritize high-impact work with categories, due dates, animated completion, and clean filtering.',
    enabled: true,
    order: 0,
  },
  {
    id: 'focus',
    label: 'Focus Mode',
    description: 'Enter deep work with an animated Pomodoro ring, custom intervals, breaks, and session history.',
    enabled: true,
    order: 1,
  },
  {
    id: 'mood',
    label: 'Daily Mood Tracker',
    description: 'Capture your energy in seconds, spot emotional patterns, and view your monthly mood calendar.',
    enabled: true,
    order: 2,
  },
  {
    id: 'journal',
    label: 'Personal Journal',
    description: 'Distraction-free daily reflections with guided prompts that turn experiences into clarity.',
    enabled: true,
    order: 3,
  },
  {
    id: 'learning',
    label: 'Learning Tracker',
    description: 'Record what you learn every day by category with structured notes and weekly progress counts.',
    enabled: true,
    order: 4,
  },
  {
    id: 'analytics',
    label: 'Productivity Analytics',
    description: 'Interactive charts driven strictly by your real habits, focus duration, mood, and learning logs.',
    enabled: true,
    order: 5,
  },
  {
    id: 'ai',
    label: 'AI Growth Assistant',
    description: 'FLOW AI reflects your actual saved data back to you with weekly summaries and actionable next steps.',
    enabled: true,
    order: 6,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    description: 'Monthly overview connecting your tasks, focus sessions, mood, learning notes, and journal reflections.',
    enabled: true,
    order: 7,
  },
];

export const DEFAULT_SETTINGS: GeneralSettings = {
  maintenanceMode: false,
  maintenanceMessage:
    'FLOWSPACE is undergoing scheduled upgrades to make your workspace even smoother. Please check back shortly.',
  websiteTitle: 'FLOWSPACE',
  defaultTheme: 'nebula',
  analyticsEnabled: true,
};

export const DEFAULT_AI_CONFIG: AIConfig = {
  enabled: true,
  provider: 'auto',
  openaiModel: 'gpt-4o-mini',
  geminiModel: 'gemini-2.0-flash',
  systemInstructions: `You are FLOW AI, a calm, insightful, encouraging personal growth and productivity assistant inside FLOWSPACE.
You receive a JSON summary of the user's ACTUAL saved tasks, focus sessions, moods, journal reflections, and learning entries.
Rules:
- Base every statistic and observation strictly on the provided data. Never invent entries or metrics.
- When data is empty or sparse, acknowledge it warmly and recommend one tiny, practical next step.
- Keep responses concise, structured with clean bullet points, and actionable.
- Never mention authentication, accounts, or logins.`,
};

function buildDefaultStore(): ServerStoreData {
  const now = new Date().toISOString();
  return {
    version: 1,
    adminUsers: [],
    sessions: [],
    publishedContent: structuredClone(DEFAULT_CONTENT),
    draftContent: structuredClone(DEFAULT_CONTENT),
    contentPublishedAt: now,
    features: structuredClone(DEFAULT_FEATURES),
    settings: structuredClone(DEFAULT_SETTINGS),
    aiConfig: structuredClone(DEFAULT_AI_CONFIG),
    analyticsEvents: [],
    activityLogs: [],
  };
}

function ensureAdminFromEnv(store: ServerStoreData): boolean {
  const envPasswordHash = process.env.ADMIN_PASSWORD_HASH;
  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envPasswordHash && !envPassword) return false;
  if (store.adminUsers.length > 0) return false;

  const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const email = (process.env.ADMIN_EMAIL || 'admin@flowspace.local').trim().toLowerCase();
  const displayName = (process.env.ADMIN_DISPLAY_NAME || 'Administrator').trim();
  const now = new Date().toISOString();
  store.adminUsers.push({
    id: `adm-${crypto.randomUUID()}`,
    username,
    email,
    displayName,
    passwordHash: envPasswordHash || hashPassword(envPassword!),
    passwordUpdatedAt: now,
    createdAt: now,
  });
  return true;
}

export function readStore(): ServerStoreData {
  let store: ServerStoreData;
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE_PATH, 'utf8')) as Partial<ServerStoreData>;
      const base = buildDefaultStore();
      store = {
        ...base,
        ...parsed,
        publishedContent: { ...base.publishedContent, ...(parsed.publishedContent ?? {}) },
        draftContent: { ...base.draftContent, ...(parsed.draftContent ?? {}) },
        settings: { ...base.settings, ...(parsed.settings ?? {}) },
        aiConfig: { ...base.aiConfig, ...(parsed.aiConfig ?? {}) },
        features: Array.isArray(parsed.features) && parsed.features.length > 0 ? parsed.features : base.features,
        adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        analyticsEvents: Array.isArray(parsed.analyticsEvents) ? parsed.analyticsEvents : [],
        activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      };
    } else {
      store = buildDefaultStore();
    }
  } catch {
    store = buildDefaultStore();
  }

  // Prune expired sessions opportunistically
  const nowMs = Date.now();
  const before = store.sessions.length;
  store.sessions = store.sessions.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
  const envAdded = ensureAdminFromEnv(store);

  if (envAdded || store.sessions.length !== before || !fs.existsSync(STORE_FILE_PATH)) {
    writeStore(store);
  }
  return store;
}

export function writeStore(store: ServerStoreData): void {
  const dir = path.dirname(STORE_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  // Keep analytics bounded to avoid unbounded disk growth
  if (store.analyticsEvents.length > 10_000) {
    store.analyticsEvents = store.analyticsEvents.slice(-10_000);
  }
  if (store.activityLogs.length > 500) {
    store.activityLogs = store.activityLogs.slice(-500);
  }
  const tmpPath = `${STORE_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_FILE_PATH);
}

export function appendActivityLog(
  store: ServerStoreData,
  adminUsername: string,
  action: string,
  detail: string
): void {
  store.activityLogs.unshift({
    id: `log-${crypto.randomUUID()}`,
    adminUsername,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
}
