import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BatteryLow,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Meh,
  Smile,
  Sparkles,
  Trash2,
  Wind,
} from 'lucide-react';
import { MoodType } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { formatDisplayDate, formatWeekdayShort, getLastNDays, getMonthMatrix, getTodayISO } from '../utils/date';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

export const MOOD_META: Record<
  MoodType,
  {
    label: MoodType;
    icon: React.FC<{ className?: string }>;
    color: string;
    dot: string;
    gradient: string;
    score: number;
  }
> = {
  Excited: {
    label: 'Excited',
    icon: Sparkles,
    color: 'text-fuchsia-300 border-fuchsia-400/40',
    dot: '#E879F9',
    gradient: 'from-fuchsia-500/25 to-violet-500/10',
    score: 6,
  },
  Happy: {
    label: 'Happy',
    icon: Smile,
    color: 'text-emerald-300 border-emerald-400/40',
    dot: '#34D399',
    gradient: 'from-emerald-500/25 to-cyan-500/10',
    score: 5,
  },
  Calm: {
    label: 'Calm',
    icon: Wind,
    color: 'text-cyan-300 border-cyan-400/40',
    dot: '#22D3EE',
    gradient: 'from-cyan-500/25 to-blue-500/10',
    score: 4,
  },
  Normal: {
    label: 'Normal',
    icon: Meh,
    color: 'text-indigo-300 border-indigo-400/40',
    dot: '#818CF8',
    gradient: 'from-indigo-500/20 to-slate-500/10',
    score: 3,
  },
  Tired: {
    label: 'Tired',
    icon: BatteryLow,
    color: 'text-amber-300 border-amber-400/40',
    dot: '#FBBF24',
    gradient: 'from-amber-500/20 to-orange-500/10',
    score: 2,
  },
  Stressed: {
    label: 'Stressed',
    icon: CloudRain,
    color: 'text-rose-300 border-rose-400/40',
    dot: '#FB7185',
    gradient: 'from-rose-500/20 to-pink-500/10',
    score: 1,
  },
};

const MOOD_LIST: MoodType[] = ['Happy', 'Excited', 'Calm', 'Normal', 'Tired', 'Stressed'];

export const MoodPage: React.FC = () => {
  const { moods, saveMood, deleteMood } = useFlow();
  const { showToast } = useToast();
  const today = getTodayISO();

  const existingToday = moods.find((m) => m.date === today);
  const [selectedMood, setSelectedMood] = useState<MoodType>(existingToday?.mood ?? 'Calm');
  const [selectedDate, setSelectedDate] = useState(today);
  const [note, setNote] = useState(existingToday?.note ?? '');

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMood(selectedMood, note, selectedDate);
    showToast('Mood saved', {
      description: `${selectedMood} logged for ${formatDisplayDate(selectedDate)}.`,
    });
  };

  const monthMatrix = useMemo(() => getMonthMatrix(calYear, calMonth), [calYear, calMonth]);
  const moodByDate = useMemo(() => {
    const map = new Map<string, (typeof moods)[number]>();
    moods.forEach((m) => map.set(m.date, m));
    return map;
  }, [moods]);

  const weeklyOverview = useMemo(() => {
    return getLastNDays(7, today).map((date) => ({
      date,
      label: formatWeekdayShort(date),
      entry: moodByDate.get(date) ?? null,
    }));
  }, [today, moodByDate]);

  const sortedHistory = useMemo(
    () => [...moods].sort((a, b) => b.date.localeCompare(a.date)),
    [moods]
  );

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  return (
    <div className="space-y-6">
      {/* Daily Mood Check-in */}
      <section className="glass-card-strong p-6 sm:p-8 border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">How are you feeling?</h2>
            <p className="mt-1 text-sm text-[#9299AD]">
              Check in for {formatDisplayDate(selectedDate)} with a quick mood & note.
            </p>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const nextDate = e.target.value;
              setSelectedDate(nextDate);
              const existing = moodByDate.get(nextDate);
              if (existing) {
                setSelectedMood(existing.mood);
                setNote(existing.note);
              } else {
                setNote('');
              }
            }}
            className="glass-input w-auto text-xs py-2"
            aria-label="Select mood date"
          />
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {MOOD_LIST.map((m) => {
              const meta = MOOD_META[m];
              const Icon = meta.icon;
              const active = selectedMood === m;
              return (
                <motion.button
                  key={m}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSelectedMood(m)}
                  className={`relative flex flex-col items-center justify-center gap-2.5 rounded-2xl border p-4 transition-all duration-200 ${
                    active
                      ? `bg-gradient-to-br ${meta.gradient} ${meta.color} shadow-glow-sm`
                      : 'border-white/[0.08] bg-white/[0.03] text-[#9299AD] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-7 w-7" />
                  <span className="text-sm font-medium">{meta.label}</span>
                  {active && (
                    <motion.span
                      layoutId="mood-active-ring"
                      className="h-1.5 w-6 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a short note about what shaped your mood..."
              className="glass-input flex-1"
              maxLength={220}
            />
            <button
              type="submit"
              className="gradient-btn shrink-0 rounded-xl px-6 py-2.5 text-sm font-semibold"
            >
              {moodByDate.has(selectedDate) ? 'Update Mood' : 'Save Mood'}
            </button>
          </div>
        </form>
      </section>

      {/* Weekly Overview & Monthly Mood Calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Mood Strip */}
        <div className="lg:col-span-5 glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-white mb-4">Weekly Mood Overview</h3>
          <div className="grid grid-cols-7 gap-2">
            {weeklyOverview.map((day) => {
              const meta = day.entry ? MOOD_META[day.entry.mood] : null;
              const Icon = meta?.icon;
              return (
                <div
                  key={day.date}
                  title={day.entry ? `${day.date}: ${day.entry.mood}` : `${day.date}: No entry`}
                  className="flex flex-col items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] py-3 px-1"
                >
                  <span className="text-[10px] text-[#9299AD]">{day.label}</span>
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                      meta ? `${meta.color} bg-gradient-to-br ${meta.gradient}` : 'border-dashed border-white/15 text-white/20'
                    }`}
                  >
                    {Icon ? <Icon className="h-4 w-4" /> : <span className="text-xs">·</span>}
                  </div>
                  <span className="text-[9px] text-[#9299AD] truncate max-w-full">
                    {day.entry ? day.entry.mood : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Monthly Mood Calendar */}
        <div className="lg:col-span-7 glass-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-semibold text-white">Monthly Mood Calendar</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[120px] text-center text-xs font-medium text-white">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-medium text-[#9299AD] mb-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="space-y-1.5">
            {monthMatrix.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1.5">
                {week.map((iso, dIdx) => {
                  if (!iso) return <div key={dIdx} className="h-10" />;
                  const entry = moodByDate.get(iso);
                  const meta = entry ? MOOD_META[entry.mood] : null;
                  const isToday = iso === today;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(iso);
                        if (entry) {
                          setSelectedMood(entry.mood);
                          setNote(entry.note);
                        } else {
                          setNote('');
                        }
                      }}
                      title={entry ? `${iso}: ${entry.mood}${entry.note ? ` — ${entry.note}` : ''}` : iso}
                      className={`relative flex h-10 flex-col items-center justify-center rounded-xl border text-xs transition ${
                        isToday
                          ? 'border-[var(--accent-tertiary)]/70 bg-white/[0.08] text-white'
                          : 'border-white/[0.06] bg-white/[0.02] text-[#9299AD] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="leading-none">{Number(iso.slice(8, 10))}</span>
                      {meta && (
                        <span
                          className="mt-1 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: meta.dot }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mood History */}
      <section className="glass-card p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-white mb-4">Mood History</h3>
        {sortedHistory.length > 0 ? (
          <div className="space-y-2.5">
            {sortedHistory.map((entry) => {
              const meta = MOOD_META[entry.mood];
              const Icon = meta.icon;
              return (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${meta.gradient} ${meta.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{entry.mood}</span>
                        <span className="text-xs text-[#9299AD]">{formatDisplayDate(entry.date)}</span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 text-xs sm:text-sm text-[#9299AD] leading-relaxed">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMood(entry.id);
                      showToast('Mood entry deleted', { variant: 'info' });
                    }}
                    aria-label="Delete mood entry"
                    className="rounded-lg p-1.5 text-[#9299AD] transition hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            compact
            icon={Smile}
            title="No moods logged yet"
            description="Select how you feel above to begin tracking your emotional energy and patterns."
          />
        )}
      </section>
    </div>
  );
};
