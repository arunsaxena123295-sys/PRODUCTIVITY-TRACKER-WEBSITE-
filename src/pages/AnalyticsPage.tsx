import React, { useMemo } from 'react';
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
import { BarChart3, BookOpen, CheckCircle2, Clock, GraduationCap, Smile } from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import { MOOD_META } from './MoodPage';
import { formatDuration, formatShortDate, formatWeekdayShort, getLastNDays, getTodayISO } from '../utils/date';
import { EmptyState } from '../components/ui/EmptyState';

const PIE_COLORS = ['#A78BFA', '#6366F1', '#22D3EE', '#34D399', '#F472B6', '#FBBF24'];

const tooltipStyle = {
  background: 'rgba(13, 18, 34, 0.96)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export const AnalyticsPage: React.FC = () => {
  const { tasks, focusSessions, moods, learning, journal } = useFlow();
  const today = getTodayISO();

  const analytics = useMemo(() => {
    const last7 = getLastNDays(7, today);
    const last30 = getLastNDays(30, today);
    const currentMonth = today.slice(0, 7);

    const completedTasks = tasks.filter((t) => t.completed);
    const taskCompletionPct =
      tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;
    const completedToday = completedTasks.filter((t) => t.completedAt?.slice(0, 10) === today).length;

    const weeklyTasks = last7.map((d) => ({
      day: formatWeekdayShort(d),
      completed: completedTasks.filter((t) => (t.completedAt?.slice(0, 10) ?? t.dueDate) === d).length,
      due: tasks.filter((t) => t.dueDate === d).length,
    }));

    const monthlyProductivity = last30.map((d) => ({
      date: formatShortDate(d),
      tasks: completedTasks.filter((t) => (t.completedAt?.slice(0, 10) ?? t.dueDate) === d).length,
      focus: focusSessions
        .filter((s) => s.completed && s.date === d && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    }));

    // Focus
    const workSessions = focusSessions.filter(
      (s) => s.completed && s.mode !== 'shortBreak' && s.mode !== 'longBreak'
    );
    const totalFocusMin = workSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const avgSessionMin =
      workSessions.length > 0 ? Math.round(totalFocusMin / workSessions.length) : 0;
    const weeklyFocus = last7.map((d) => ({
      day: formatWeekdayShort(d),
      minutes: workSessions.filter((s) => s.date === d).reduce((sum, s) => sum + s.durationMinutes, 0),
    }));

    // Mood
    const moodMap = new Map<string, number>();
    moods.forEach((m) => moodMap.set(m.mood, (moodMap.get(m.mood) ?? 0) + 1));
    const moodDistribution = Array.from(moodMap.entries()).map(([name, value]) => ({
      name,
      value,
      color: MOOD_META[name as keyof typeof MOOD_META]?.dot ?? '#A78BFA',
    }));
    const weeklyMood = last7.map((d) => {
      const m = moods.find((x) => x.date === d);
      return {
        day: formatWeekdayShort(d),
        score: m ? MOOD_META[m.mood].score : 0,
        mood: m ? m.mood : 'None',
      };
    });

    // Learning
    const learnCatMap = new Map<string, number>();
    learning.forEach((l) => learnCatMap.set(l.category, (learnCatMap.get(l.category) ?? 0) + 1));
    const learningByCategory = Array.from(learnCatMap.entries()).map(([name, count]) => ({
      name,
      count,
    }));
    const weeklyLearning = last7.map((d) => ({
      day: formatWeekdayShort(d),
      entries: learning.filter((l) => l.date === d).length,
    }));

    // Journal
    const journalThisMonth = journal.filter((j) => j.date.startsWith(currentMonth)).length;
    const journalMonthlySeries = [3, 2, 1, 0].map((weeksAgo) => {
      const end = last30[Math.min(last30.length - 1, last30.length - 1 - weeksAgo * 7)];
      const start = getLastNDays(7, end)[0];
      return {
        label: weeksAgo === 0 ? 'This wk' : `${weeksAgo}w ago`,
        entries: journal.filter((j) => j.date >= start && j.date <= end).length,
      };
    });

    const uniqueJournalDays = new Set(journal.filter((j) => j.date >= last30[0]).map((j) => j.date)).size;
    const journalConsistencyPct = Math.round((uniqueJournalDays / 30) * 100);

    return {
      completedToday,
      taskCompletionPct,
      totalFocusMin,
      avgSessionMin,
      weeklyTasks,
      monthlyProductivity,
      weeklyFocus,
      moodDistribution,
      weeklyMood,
      learningByCategory,
      weeklyLearning,
      journalThisMonth,
      journalMonthlySeries,
      journalConsistencyPct,
      totalRecords:
        tasks.length + focusSessions.length + moods.length + learning.length + journal.length,
    };
  }, [tasks, focusSessions, moods, learning, journal, today]);

  return (
    <div className="space-y-6">
      {/* Header notice emphasizing honest data */}
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Productivity Analytics</h2>
          <p className="mt-1 text-sm text-[#9299AD]">
            Every chart below is computed live from your actual saved entries — never fabricated stats.
          </p>
        </div>
        <span className="self-start sm:self-center rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          {analytics.totalRecords} real record(s) indexed
        </span>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {[
          {
            label: 'Task Completion',
            value: `${analytics.taskCompletionPct}%`,
            sub: `${analytics.completedToday} done today`,
            icon: CheckCircle2,
            color: 'text-emerald-300',
          },
          {
            label: 'Total Focus Hours',
            value: `${(analytics.totalFocusMin / 60).toFixed(1)}h`,
            sub: `Avg ${formatDuration(analytics.avgSessionMin)} / session`,
            icon: Clock,
            color: 'text-[var(--accent-tertiary)]',
          },
          {
            label: 'Mood Check-ins',
            value: `${moods.length}`,
            sub: `${analytics.moodDistribution.length} mood types logged`,
            icon: Smile,
            color: 'text-fuchsia-300',
          },
          {
            label: 'Learning Entries',
            value: `${learning.length}`,
            sub: `${analytics.learningByCategory.length} active categories`,
            icon: GraduationCap,
            color: 'text-[var(--accent-primary)]',
          },
          {
            label: 'Journal Consistency',
            value: `${analytics.journalConsistencyPct}%`,
            sub: `${analytics.journalThisMonth} this month`,
            icon: BookOpen,
            color: 'text-amber-300',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#9299AD]">{kpi.label}</span>
                <Icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white">{kpi.value}</p>
              <p className="mt-0.5 text-[11px] text-[#9299AD]">{kpi.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Productivity Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Weekly Task Completion</h3>
          <p className="text-xs text-[#9299AD] mb-4">Completed vs due tasks (last 7 days)</p>
          {tasks.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weeklyTasks} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="day" stroke="#6d758c" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="due" name="Due" fill="rgba(255,255,255,0.16)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#A78BFA" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={CheckCircle2} title="No task data yet" description="Add and complete tasks to visualize daily and weekly trends." />
          )}
        </div>

        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Weekly Focus Activity</h3>
          <p className="text-xs text-[#9299AD] mb-4">Deep focus minutes logged (last 7 days)</p>
          {analytics.totalFocusMin > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.weeklyFocus} margin={{ left: -16, right: 8 }}>
                  <defs>
                    <linearGradient id="focusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="day" stroke="#6d758c" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="minutes" name="Focus Min" stroke="#22D3EE" strokeWidth={2.5} fill="url(#focusAreaGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={Clock} title="No focus sessions yet" description="Complete a focus session to chart your deep work hours." />
          )}
        </div>
      </section>

      {/* Monthly Productivity Trend */}
      <section className="glass-card p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-white">30-Day Productivity Trend</h3>
        <p className="text-xs text-[#9299AD] mb-4">Combined tasks completed & focus minutes over the past month</p>
        {analytics.totalRecords > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyProductivity} margin={{ left: -16, right: 8 }}>
                <defs>
                  <linearGradient id="monthFocusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="date" stroke="#6d758c" fontSize={10} minTickGap={24} tickLine={false} axisLine={false} />
                <YAxis stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="focus" name="Focus Min" stroke="#6366F1" strokeWidth={2} fill="url(#monthFocusGrad)" />
                <Area type="monotone" dataKey="tasks" name="Tasks Done" stroke="#34D399" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState compact icon={BarChart3} title="Your 30-day timeline is ready" description="As you use tasks and Focus Mode, your longitudinal rhythm appears here." />
        )}
      </section>

      {/* Mood, Learning & Journal Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Mood Distribution</h3>
          <p className="text-xs text-[#9299AD] mb-4">Share of each logged mood</p>
          {analytics.moodDistribution.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.moodDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {analytics.moodDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={Smile} title="No mood data yet" description="Log your daily mood to reveal emotional balance." />
          )}
          {analytics.moodDistribution.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 justify-center">
              {analytics.moodDistribution.map((m) => (
                <span key={m.name} className="inline-flex items-center gap-1.5 text-[11px] text-[#9299AD]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                  {m.name} ({m.value})
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Learning Categories</h3>
          <p className="text-xs text-[#9299AD] mb-4">Distribution across topics learned</p>
          {analytics.learningByCategory.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.learningByCategory} layout="vertical" margin={{ left: 10, right: 12 }}>
                  <XAxis type="number" stroke="#6d758c" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#9299AD" fontSize={10} width={88} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Entries" fill="#34D399" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={GraduationCap} title="No learning logs yet" description="Add entries in What I Learned to track your growth mix." />
          )}
        </div>

        <div className="glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white">Journal Activity</h3>
          <p className="text-xs text-[#9299AD] mb-4">Entries over the last 4 weeks</p>
          {journal.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.journalMonthlySeries} margin={{ left: -24, right: 8 }}>
                  <XAxis dataKey="label" stroke="#6d758c" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6d758c" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="entries" name="Entries" fill="#E879F9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={BookOpen} title="No journal entries yet" description="Write reflections to track consistency month over month." />
          )}
        </div>
      </section>
    </div>
  );
};
