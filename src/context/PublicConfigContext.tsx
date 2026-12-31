import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MOTIVATIONAL_QUOTES } from '../data/quotes';
import {
  PublicConfigPayload,
  PublicFeatureConfig,
  PublicFeatureId,
  PublicSiteSettings,
  PublicWebsiteContent,
} from '../types/admin';

const DEFAULT_PUBLIC_CONTENT: PublicWebsiteContent = {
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
  quotes: MOTIVATIONAL_QUOTES,
};

const DEFAULT_PUBLIC_FEATURES: PublicFeatureConfig[] = [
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

const DEFAULT_PUBLIC_SETTINGS: PublicSiteSettings = {
  maintenanceMode: false,
  maintenanceMessage:
    'FLOWSPACE is undergoing scheduled upgrades to make your workspace even smoother. Please check back shortly.',
  websiteTitle: 'FLOWSPACE',
  defaultTheme: 'nebula',
  analyticsEnabled: true,
};

interface PublicConfigContextValue {
  content: PublicWebsiteContent;
  features: PublicFeatureConfig[];
  settings: PublicSiteSettings;
  aiEnabled: boolean;
  loaded: boolean;
  refreshPublicConfig: () => Promise<void>;
  isFeatureEnabled: (id: PublicFeatureId) => boolean;
  trackEvent: (eventType: 'visit' | 'page_view' | 'feature_use', path: string, featureId?: string) => void;
}

const PublicConfigContext = createContext<PublicConfigContextValue | null>(null);

function getOrCreateAnonSessionId(): string {
  try {
    const key = 'flowspace.anon_session';
    let id = window.sessionStorage.getItem(key);
    if (!id) {
      id = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      window.sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

export const PublicConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [content, setContent] = useState<PublicWebsiteContent>(DEFAULT_PUBLIC_CONTENT);
  const [features, setFeatures] = useState<PublicFeatureConfig[]>(DEFAULT_PUBLIC_FEATURES);
  const [settings, setSettings] = useState<PublicSiteSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const visitSentRef = useRef(false);
  const lastPathRef = useRef<string | null>(null);

  const refreshPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as Partial<PublicConfigPayload>;
      if (data.content) setContent({ ...DEFAULT_PUBLIC_CONTENT, ...data.content });
      if (Array.isArray(data.features) && data.features.length > 0) {
        setFeatures([...data.features].sort((a, b) => a.order - b.order));
      }
      if (data.settings) setSettings({ ...DEFAULT_PUBLIC_SETTINGS, ...data.settings });
      if (typeof data.aiEnabled === 'boolean') setAiEnabled(data.aiEnabled);
    } catch {
      // Static deployments fall back gracefully to default public copy
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshPublicConfig();
  }, [refreshPublicConfig]);

  // Keep document title synchronized with published website title
  useEffect(() => {
    const title = settings.websiteTitle || content.websiteTitle || 'FLOWSPACE';
    const tagline = content.tagline || 'Plan Your Day. Build Your Future.';
    if (location.pathname.startsWith('/admin')) {
      document.title = `Admin — ${title}`;
    } else {
      document.title = `${title} — ${tagline}`;
    }
  }, [settings.websiteTitle, content.websiteTitle, content.tagline, location.pathname]);

  // Privacy-respecting analytics beacon (NO personal task/journal/mood/profile data)
  const trackEvent = useCallback(
    (eventType: 'visit' | 'page_view' | 'feature_use', path: string, featureId?: string) => {
      if (!settings.analyticsEnabled || path.startsWith('/admin')) return;
      const anonId = getOrCreateAnonSessionId();
      fetch('/api/public/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType, path, featureId, anonId }),
        keepalive: true,
      }).catch(() => {
        // Silently ignore if backend is unavailable
      });
    },
    [settings.analyticsEnabled]
  );

  // Track initial visit and public route changes
  useEffect(() => {
    if (!loaded || location.pathname.startsWith('/admin')) return;
    if (!visitSentRef.current) {
      visitSentRef.current = true;
      trackEvent('visit', location.pathname);
    }
    if (lastPathRef.current !== location.pathname) {
      lastPathRef.current = location.pathname;
      const featureMap: Record<string, string> = {
        '/tasks': 'tasks',
        '/focus': 'focus',
        '/mood': 'mood',
        '/journal': 'journal',
        '/learning': 'learning',
        '/analytics': 'analytics',
        '/ai': 'ai',
        '/calendar': 'calendar',
      };
      const featureId = featureMap[location.pathname];
      trackEvent('page_view', location.pathname);
      if (featureId) {
        trackEvent('feature_use', location.pathname, featureId);
      }
    }
  }, [loaded, location.pathname, trackEvent]);

  const isFeatureEnabled = useCallback(
    (id: PublicFeatureId) => {
      const found = features.find((f) => f.id === id);
      return found ? found.enabled : true;
    },
    [features]
  );

  return (
    <PublicConfigContext.Provider
      value={{
        content,
        features,
        settings,
        aiEnabled,
        loaded,
        refreshPublicConfig,
        isFeatureEnabled,
        trackEvent,
      }}
    >
      {children}
    </PublicConfigContext.Provider>
  );
};

export function usePublicConfig(): PublicConfigContextValue {
  const ctx = useContext(PublicConfigContext);
  if (!ctx) throw new Error('usePublicConfig must be used within PublicConfigProvider');
  return ctx;
}
