export type ThemeId = 'nebula' | 'aurora' | 'solar' | 'midnight';

export type PublicFeatureId =
  | 'tasks'
  | 'focus'
  | 'mood'
  | 'journal'
  | 'learning'
  | 'analytics'
  | 'ai'
  | 'calendar';

export interface FeatureConfig {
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

export interface WebsiteContent {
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

export interface GeneralSettings {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  websiteTitle: string;
  defaultTheme: ThemeId;
  analyticsEnabled: boolean;
}

export interface AIConfig {
  enabled: boolean;
  provider: 'auto' | 'openai' | 'gemini' | 'demo';
  openaiModel: string;
  geminiModel: string;
  systemInstructions: string;
}

export interface AdminUserRecord {
  id: string;
  username: string;
  email: string;
  displayName: string;
  passwordHash: string; // scrypt$<salt>$<hash>
  passwordUpdatedAt: string;
  createdAt: string;
}

export interface AdminSessionRecord {
  id: string;
  adminId: string;
  tokenHash: string; // SHA-256 hex digest of raw cookie token
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface AnalyticsEventRecord {
  id: string;
  eventType: 'visit' | 'page_view' | 'feature_use';
  path: string;
  featureId?: string;
  deviceCategory: 'mobile' | 'tablet' | 'desktop';
  anonSessionHash: string;
  createdAt: string;
}

export interface AdminActivityLogRecord {
  id: string;
  adminUsername: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface ServerStoreData {
  version: number;
  adminUsers: AdminUserRecord[];
  sessions: AdminSessionRecord[];
  publishedContent: WebsiteContent;
  draftContent: WebsiteContent;
  contentPublishedAt: string;
  features: FeatureConfig[];
  settings: GeneralSettings;
  aiConfig: AIConfig;
  analyticsEvents: AnalyticsEventRecord[];
  activityLogs: AdminActivityLogRecord[];
}
