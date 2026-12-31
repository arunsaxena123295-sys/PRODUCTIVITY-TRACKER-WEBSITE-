-- FLOWSPACE Admin Panel & Analytics — Supabase / PostgreSQL Schema
-- IMPORTANT:
--   * Public FLOWSPACE productivity data (tasks, journal, mood, learning) remains private
--     in each user's browser localStorage unless a user explicitly opts into future sync.
--   * Admin tables are strictly protected with Row Level Security (RLS). Never expose
--     service_role keys or password hashes to client bundles.

create extension if not exists "pgcrypto";

-- 1. Admin Users (server-side only)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  email text not null unique,
  display_name text not null default 'Administrator',
  password_hash text not null,
  password_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 2. Admin Sessions (stores ONLY SHA-256 hash of HttpOnly cookie token)
create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_users(id) on delete cascade,
  token_hash text not null unique,
  user_agent text not null default '',
  ip_address text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists idx_admin_sessions_admin on public.admin_sessions(admin_id);
create index if not exists idx_admin_sessions_expires on public.admin_sessions(expires_at);

-- 3. Website Content (draft + published JSON payloads)
create table if not exists public.website_content (
  id integer primary key default 1 check (id = 1),
  draft_content jsonb not null,
  published_content jsonb not null,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Feature Configuration (controls public visibility, labels, order without deleting user data)
create table if not exists public.feature_configs (
  id text primary key,
  label text not null,
  description text not null,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 5. Website Settings (general & AI non-secret config)
create table if not exists public.website_settings (
  id integer primary key default 1 check (id = 1),
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'FLOWSPACE is undergoing scheduled upgrades.',
  website_title text not null default 'FLOWSPACE',
  default_theme text not null default 'nebula',
  analytics_enabled boolean not null default true,
  ai_enabled boolean not null default true,
  ai_provider text not null default 'auto',
  ai_openai_model text not null default 'gpt-4o-mini',
  ai_gemini_model text not null default 'gemini-2.0-flash',
  ai_system_instructions text not null default '',
  updated_at timestamptz not null default now()
);

-- 6. Privacy-Respecting Analytics Events (NO personal journal/mood/task content)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('visit', 'page_view', 'feature_use')),
  path text not null,
  feature_id text,
  device_category text not null check (device_category in ('mobile', 'tablet', 'desktop')),
  anon_session_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_created on public.analytics_events(created_at desc);
create index if not exists idx_analytics_event_type on public.analytics_events(event_type);

-- 7. Admin Activity Logs (audit trail)
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_username text not null,
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_logs_created on public.admin_activity_logs(created_at desc);

-- Enable strict Row Level Security on every table
alter table public.admin_users enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.website_content enable row level security;
alter table public.feature_configs enable row level security;
alter table public.website_settings enable row level security;
alter table public.analytics_events enable row level security;
alter table public.admin_activity_logs enable row level security;

-- Public read policies ONLY for non-sensitive site configuration & feature flags
create policy "Public read published website content"
  on public.website_content for select using (true);

create policy "Public read feature configs"
  on public.feature_configs for select using (true);

create policy "Public read non-secret website settings"
  on public.website_settings for select using (true);

-- All writes & all reads of admin_users, admin_sessions, analytics_events, and admin_activity_logs
-- are restricted to server-side service_role credentials (no anon access).
