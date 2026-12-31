import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Eye,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { AdminOverviewPayload } from '../../types/admin';
import { EmptyState } from '../../components/ui/EmptyState';

const tooltipStyle = {
  background: 'rgba(13, 18, 34, 0.96)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '12px',
};

const DEVICE_COLORS = ['#A78BFA', '#22D3EE', '#34D399'];

interface AdminOverviewPageProps {
  mode?: 'overview' | 'analytics';
}

export const AdminOverviewPage: React.FC<AdminOverviewPageProps> = ({ mode = 'overview' }) => {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'custom'>('7d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && fromDate) qs.set('from', fromDate);
      if (range === 'custom' && toDate) qs.set('to', toDate);
      const endpoint = mode === 'analytics' ? '/api/admin/analytics' : '/api/admin/overview';
      const res = await fetch(`${endpoint}?${qs.toString()}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Unable to load analytics data');
      const json = (await res.json()) as AdminOverviewPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [range, fromDate, toDate, mode]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const hasTraffic = Boolean(data && (data.totalPageViews > 0 || data.totalVisits > 0 || data.totalFeatureInteractions > 0));
  const hasDevices = Boolean(data && data.deviceCategories.some((d) => d.value > 0));

  return (
    <div className="space-y-6">
      {/* Header + Date Filters */}
      <section className="glass-card p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            {mode === 'analytics' ? 'Activity Analytics' : 'Admin Overview'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#9299AD]">
            Real privacy-respecting metrics collected from the backend — never invented counts or private user journals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'custom', label: 'Custom' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id as 'today' | '7d' | '30d' | 'custom')}
                className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition ${
                  range === item.id ? 'bg-white/[0.12] text-white' : 'text-[#9299AD] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={fetchOverview}
            aria-label="Refresh analytics"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#9299AD] hover:bg-white/10 hover:text-white"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {range === 'custom' && (
        <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="mb-1 block text-xs text-[#9299AD]">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="glass-input py-2 text-xs"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs text-[#9299AD]">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="glass-input py-2 text-xs"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Website Visits</span>
            <Users className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
            {data ? data.totalVisits : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9299AD]">
            {data ? `${data.uniqueSessions} anonymous session(s)` : 'Loading...'}
          </p>
        </div>

        <div className="glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Page Views</span>
            <Eye className="h-4 w-4 text-[var(--accent-tertiary)]" />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
            {data ? data.totalPageViews : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9299AD]">Public route visits</p>
        </div>

        <div className="glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Feature Interactions</span>
            <Sparkles className="h-4 w-4 text-fuchsia-300" />
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
            {data ? data.totalFeatureInteractions : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9299AD]">Anonymous module opens</p>
        </div>

        <div className="glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>System Status</span>
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-white">
            {data?.systemHealth.maintenanceMode ? 'Maintenance' : 'Operational'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#9299AD]">
            {data
              ? `${data.systemHealth.enabledFeaturesCount}/${data.systemHealth.totalFeaturesCount} modules active`
              : 'Loading...'}
          </p>
        </div>
      </section>

      {/* Traffic Trend & Device Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Traffic Trends</h3>
          <p className="text-xs text-[#9299AD] mb-4">Daily page views & feature interactions</p>
          {hasTraffic && data ? (
            <div className="h-56 sm:h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trafficSeries} margin={{ left: -18, right: 8 }}>
                  <defs>
                    <linearGradient id="admViewsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#A78BFA" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="views" name="Page Views" stroke="#A78BFA" strokeWidth={2.5} fill="url(#admViewsGrad)" />
                  <Area type="monotone" dataKey="interactions" name="Interactions" stroke="#22D3EE" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              compact
              icon={BarChart3}
              title="No recorded traffic in this range"
              description="Open public FLOWSPACE pages to start collecting anonymous page view and module usage statistics."
            />
          )}
        </div>

        <div className="lg:col-span-4 glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Device Categories</h3>
          <p className="text-xs text-[#9299AD] mb-4">Derived from User-Agent headers</p>
          {hasDevices && data ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.deviceCategories.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={4}
                    >
                      {data.deviceCategories.map((d, idx) => (
                        <Cell key={d.name} fill={DEVICE_COLORS[idx % DEVICE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-[#9299AD]">
                {data.deviceCategories.map((d, i) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DEVICE_COLORS[i] }} />
                    {d.name}: {d.value}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <EmptyState compact icon={MonitorSmartphone} title="No device metrics yet" description="Metrics populate as visitors browse." />
          )}
        </div>
      </section>

      {/* Top Pages & Feature Usage */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white mb-4">Most Visited Pages</h3>
          {data && data.topPages.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#9299AD]">
                    <th className="pb-2.5 font-medium">Route</th>
                    <th className="pb-2.5 text-right font-medium">Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {data.topPages.map((p) => (
                    <tr key={p.path}>
                      <td className="py-2.5 font-mono text-xs text-white/90">{p.path}</td>
                      <td className="py-2.5 text-right text-xs font-semibold text-[var(--accent-tertiary)]">
                        {p.views}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[#9299AD]">No page view data for this range yet.</p>
          )}
        </div>

        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white mb-4">Feature Usage</h3>
          {data && data.featureUsage.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.featureUsage} margin={{ left: -20, right: 8 }}>
                  <XAxis dataKey="featureId" stroke="#9299AD" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Interactions" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-[#9299AD]">No feature interactions logged yet.</p>
          )}
        </div>
      </section>

      {/* Recent Admin Activity */}
      {mode === 'overview' && (
        <section className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
            Recent Admin Activity
          </h3>
          {data && data.recentActivity.length > 0 ? (
            <div className="space-y-2.5">
              {data.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-white">{log.adminUsername}</span>{' '}
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent-tertiary)]">
                      {log.action}
                    </span>
                    <p className="mt-1 text-[#9299AD]">{log.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#6d758c]">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#9299AD]">No administrative actions recorded yet.</p>
          )}
        </section>
      )}
    </div>
  );
};
