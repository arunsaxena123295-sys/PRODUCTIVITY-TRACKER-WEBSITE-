import { ThemeId } from './flowspace';

export type PublicFeatureId =
  | 'tasks'
  | 'focus'
  | 'mood'
  | 'journal'
  | 'learning'
  | 'analytics'
  | 'ai'
  | 'calendar';

export interface PublicFeatureConfig {
  id: PublicFeatureId;
  label: string;
  description: string;
  enabled: boolean;
  order: number;
}

export interface QuoteItem {
  text: string;
  author: string;
}

export interface PublicWebsiteContent {
  websiteTitle: string;
  tagline: string;
  heroHeadingLine1: string;
  heroHeadingLine2: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  finalCtaHeading: string;
  finalCtaHighlight: string;
  finalCtaDescription: string;
  finalCtaButton: string;
  footerText: string;
  quotes: QuoteItem[];
}

export interface PublicSiteSettings {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  websiteTitle: string;
  defaultTheme: ThemeId;
  analyticsEnabled: boolean;
}

export interface PublicConfigPayload {
  content: PublicWebsiteContent;
  contentPublishedAt: string;
  features: PublicFeatureConfig[];
  settings: PublicSiteSettings;
  aiEnabled: boolean;
}

export interface AdminUserPublic {
  id: string;
  username: string;
  email: string;
  displayName: string;
  passwordUpdatedAt: string;
}

export interface AdminSessionPublic {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface AdminActivityLog {
  id: string;
  adminUsername: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface AdminOverviewPayload {
  range: string;
  totalVisits: number;
  totalPageViews: number;
  uniqueSessions: number;
  totalFeatureInteractions: number;
  topPages: Array<{ path: string; views: number }>;
  featureUsage: Array<{ featureId: string; count: number }>;
  deviceCategories: Array<{ name: string; value: number }>;
  trafficSeries: Array<{ date: string; views: number; visits: number; interactions: number }>;
  recentActivity: AdminActivityLog[];
  systemHealth: {
    maintenanceMode: boolean;
    analyticsEnabled: boolean;
    aiEnabled: boolean;
    enabledFeaturesCount: number;
    totalFeaturesCount: number;
    activeSessionsCount: number;
  };
}

export interface AdminAIConfig {
  enabled: boolean;
  provider: 'auto' | 'openai' | 'gemini' | 'demo';
  openaiModel: string;
  geminiModel: string;
  systemInstructions: string;
}
