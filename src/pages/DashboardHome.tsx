import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  GraduationCap,
  Quote,
  RefreshCw,
  Smile,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFlow } from '../context/FlowContext';
import { usePublicConfig } from '../context/PublicConfigContext';
import { MOTIVATIONAL_QUOTES } from '../data/quotes';
import {
  formatDuration,
  formatFullToday,
  formatWeekdayShort,
  getLastNDays,
  getTodayISO,
} from '../utils/date';
import { CircularProgress } from '../components/ui/CircularProgress';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { EmptyState } from '../components/ui/EmptyState';

export const DashboardHome: React.FC = () => {
  const {
    profile,
    tasks,
    focusSessions,
    moods,
    journal,
    learning,
    preferences,
    openProfileModal,
  } = useFlow();
  const navigate = useNavigate();
  const { content } = usePublicConfig();
  const quoteList = content.quotes && content.quotes.length > 0 ? content.quotes : MOTIVATIONAL_QUOTES;

  const [quoteIdx, setQuoteIdx] = useState(0);
  const { greetingPeriod, dateLabel, dayLabel } = formatFullToday();
  const today = getTodayISO();

  const refreshQuote = () => {
    setQuoteIdx((prev) => (prev + 1) % quoteList.length);
  };

  const stats = useMemo(() => {
    const completedTasks = tasks.filter((t) => t.completed);
    const pendingTasks = tasks.filter((t) => !t.completed);
    const completedToday = completedTasks.filter((t) => t.completedAt?.slice(0, 10) === today).length;
    const dueTodayTotal = tasks.filter((t) => t.dueDate === today).length;
    const focusTodayMinutes = focusSessions
      .filter((s) => s.completed && s.date === today && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const todayMood = moods.find((m) => m.date === today) ?? null;
    const todayLearning = learning.filter((l) => l.date === today);

    // Daily progress blends tasks + focus target (honest calculation)
    const taskTarget = Math.max(1, dueTodayTotal || preferences.dailyTaskTarget);
    const taskRatio = Math.min(1, completedToday / taskTarget);
    const focusRatio = Math.min(1, focusTodayMinutes / Math.max(1, preferences.dailyFocusTargetMinutes));
    const hasActivityToday = completedToday > 0 || focusTodayMinutes > 0 || Boolean(todayMood) || todayLearning.length > 0;
    const dailyProgress = Math.round((taskRatio * 0.6 + focusRatio * 0.4) * 100);

    // Weekly overview data from actual saved records
    const weekDays = getLastNDays(7, today);
    const weeklyData = weekDays.map((day) => {
      const done = completedTasks.filter((t) => (t.completedAt?.slice(0, 10) ?? t.dueDate) === day).length;
      const focusMin = focusSessions
        .filter((s) => s.completed && s.date === day && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        day: formatWeekdayShort(day),
        tasks: done,
        focus: focusMin,
      };
    });

    const hasWeeklyActivity = weeklyData.some((d) => d.tasks > 0 || d.focus > 0);

    return {
      completedCount: completedTasks.length,
      pendingCount: pendingTasks.length,
      completedToday,
      focusTodayMinutes,
      todayMood,
      todayLearning,
      dailyProgress,
      hasActivityToday,
      weeklyData,
      hasWeeklyActivity,
      upcomingTasks: pendingTasks.slice(0, 4),
    };
  }, [tasks, focusSessions, moods, learning, preferences, today]);

  const quote = quoteList[quoteIdx % quoteList.length];
  const displayName = profile?.fullName?.trim() || null;

  return (
    <div className="space-y-6">
      {/* Greeting Header Card */}
      <section className="glass-card-strong relative overflow-hidden p-6 sm:p-8 border border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[95px] opacity-30"
          style={{ background: 'var(--gradient-main)' }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent-tertiary)]">
              <span>{dayLabel}</span>
              <span className="h-1 w-1 rounded-full bg-white/30" />
              <span>{dateLabel}</span>
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {greetingPeriod}
              {displayName ? (
                <>
                  , <span className="gradient-text">{displayName.split(' ')[0]}</span>
                </>
              ) : (
                <>
                  , <span className="gradient-text">Creator</span>
                </>
              )}
            </h2>
            <p className="max-w-xl text-sm text-[#9299AD]">
              {profile?.currentGoal ? (
                <span className="inline-flex items-center gap-1.5 text-white/85">
                  <Target className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
                  Current goal: {profile.currentGoal}
                </span>
              ) : (
                'Every small step logged today builds unstoppable momentum. Start with one priority or focus session.'
              )}
            </p>
            {!profile && (
              <button
                type="button"
                onClick={openProfileModal}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-primary)]/20"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Personalize with an optional local profile
              </button>
            )}
          </div>

          <div className="flex items-center gap-5 self-start lg:self-center">
            <CircularProgress value={stats.dailyProgress} size={126} strokeWidth={10} id="dash-daily-ring">
              <span className="font-display text-2xl font-bold text-white">
                <AnimatedCounter value={stats.dailyProgress} suffix="%" />
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#9299AD]">Daily Goal</span>
            </CircularProgress>
            <div className="hidden sm:block space-y-2 text-xs text-[#9299AD]">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                <span>
                  {stats.completedToday} / {preferences.dailyTaskTarget} tasks today
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-tertiary)]" />
                <span>
                  {formatDuration(stats.focusTodayMinutes)} / {formatDuration(preferences.dailyFocusTargetMinutes)} focus
                </span>
              </div>
              <Link
                to="/focus"
                className="mt-1 inline-flex items-center gap-1 text-[var(--accent-tertiary)] hover:underline"
              >
                Start Focus Session <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link to="/tasks" className="glass-card glow-border p-5 transition hover:bg-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9299AD]">Tasks Completed</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={stats.completedCount} />
          </p>
          <p className="mt-1 text-xs text-[#9299AD]">
            {stats.pendingCount} pending · {stats.completedToday} done today
          </p>
        </Link>

        <Link to="/tasks" className="glass-card glow-border p-5 transition hover:bg-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9299AD]">Pending Tasks</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 border border-violet-400/20">
              <CheckSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={stats.pendingCount} />
          </p>
          <p className="mt-1 text-xs text-[#9299AD]">
            {tasks.filter((t) => !t.completed && t.priority === 'High').length} high priority
          </p>
        </Link>

        <Link to="/focus" className="glass-card glow-border p-5 transition hover:bg-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9299AD]">Today's Focus Time</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/20">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-white">
            {formatDuration(stats.focusTodayMinutes)}
          </p>
          <p className="mt-1 text-xs text-[#9299AD]">
            {focusSessions.filter((s) => s.completed && s.date === today).length} session(s) today
          </p>
        </Link>

        <Link to="/mood" className="glass-card glow-border p-5 transition hover:bg-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9299AD]">Current Mood</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-400/20">
              <Smile className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-white">
            {stats.todayMood ? stats.todayMood.mood : 'Not Logged'}
          </p>
          <p className="mt-1 truncate text-xs text-[#9299AD]">
            {stats.todayMood?.note || 'Tap to check in today'}
          </p>
        </Link>
      </section>

      {/* Weekly Chart + Quote & Learning */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 glass-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Weekly Productivity Overview
              </h3>
              <p className="text-xs text-[#9299AD]">
                Live tasks completed & focus minutes over the last 7 days
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-tertiary)] hover:underline"
            >
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.hasWeeklyActivity ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.weeklyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <XAxis dataKey="day" stroke="#6d758c" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(13, 18, 34, 0.96)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="tasks" name="Tasks Done" fill="#A78BFA" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="focus" name="Focus Min" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              compact
              icon={Timer}
              title="No activity logged yet this week"
              description="Complete a task or finish a focus session and your real weekly rhythm will appear here automatically."
              actionLabel="Add Your First Task"
              onAction={() => navigate('/tasks')}
            />
          )}
        </div>

        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* Motivational Quote */}
          <div className="glass-card relative overflow-hidden p-5 sm:p-6 flex-1 flex flex-col justify-between bg-gradient-to-br from-[var(--accent-primary)]/10 via-transparent to-[var(--accent-tertiary)]/10">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                <Quote className="h-3.5 w-3.5" />
                Daily Spark
              </span>
              <button
                type="button"
                onClick={refreshQuote}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] transition hover:bg-white/10 hover:text-white active:rotate-180"
                aria-label="Refresh motivational quote"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
            <blockquote className="text-sm sm:text-base leading-relaxed text-white/95 font-medium">
              “{quote.text}”
            </blockquote>
            <p className="mt-3 text-xs text-[#9299AD]">— {quote.author}</p>
          </div>

          {/* Daily Learning Summary */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-emerald-300" />
                Today's Learning
              </h3>
              <Link to="/learning" className="text-xs text-[var(--accent-tertiary)] hover:underline">
                View all
              </Link>
            </div>
            {stats.todayLearning.length > 0 ? (
              <ul className="space-y-2">
                {stats.todayLearning.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2"
                  >
                    <p className="text-xs font-medium text-white truncate">{item.topic}</p>
                    <p className="text-[11px] text-[#9299AD]">{item.category}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#9299AD]">
                Nothing recorded today yet. Capture one takeaway to keep your learning streak alive.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Row: Up Next & Quick Jump */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-white">Up Next</h3>
            <Link to="/tasks" className="text-xs font-medium text-[var(--accent-tertiary)] hover:underline">
              Manage Tasks
            </Link>
          </div>
          {stats.upcomingTasks.length > 0 ? (
            <div className="space-y-2.5">
              {stats.upcomingTasks.map((task) => (
                <Link
                  key={task.id}
                  to="/tasks"
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition hover:border-white/15 hover:bg-white/[0.06]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{task.title}</p>
                    <p className="text-xs text-[#9299AD]">
                      {task.category} · Due {task.dueDate}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      task.priority === 'High'
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-400/25'
                        : task.priority === 'Medium'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-400/25'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                    }`}
                  >
                    {task.priority}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              icon={CheckSquare}
              title="Clear horizon"
              description="No pending tasks right now. Add tomorrow's top priorities to stay proactive."
            />
          )}
        </div>

        <div className="lg:col-span-5 glass-card p-5 sm:p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Focus Timer', sub: 'Start deep work', to: '/focus', icon: Timer, color: 'text-cyan-300' },
              { label: 'Daily Journal', sub: `${journal.length} entries`, to: '/journal', icon: BookOpen, color: 'text-fuchsia-300' },
              { label: 'Log Learning', sub: `${learning.length} notes`, to: '/learning', icon: GraduationCap, color: 'text-emerald-300' },
              { label: 'Ask FLOW AI', sub: 'Get insights', to: '/ai', icon: Sparkles, color: 'text-[var(--accent-primary)]' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.07]"
                >
                  <Icon className={`h-5 w-5 ${action.color}`} />
                  <p className="mt-3 text-sm font-semibold text-white">{action.label}</p>
                  <p className="text-[11px] text-[#9299AD]">{action.sub}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
