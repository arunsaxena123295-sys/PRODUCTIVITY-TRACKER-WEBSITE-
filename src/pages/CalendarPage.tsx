import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Smile,
  Timer,
} from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import { formatDisplayDate, getMonthMatrix, getTodayISO } from '../utils/date';
import { MOOD_META } from './MoodPage';

export const CalendarPage: React.FC = () => {
  const { tasks, journal, learning, moods, focusSessions } = useFlow();
  const today = getTodayISO();
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);

  const matrix = useMemo(() => getMonthMatrix(year, month), [year, month]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const dayData = useMemo(() => {
    const dayTasks = tasks.filter((t) => t.dueDate === selectedDate);
    const dayJournal = journal.filter((j) => j.date === selectedDate);
    const dayLearning = learning.filter((l) => l.date === selectedDate);
    const dayMood = moods.find((m) => m.date === selectedDate) ?? null;
    const dayFocus = focusSessions.filter((s) => s.date === selectedDate && s.completed);
    return { dayTasks, dayJournal, dayLearning, dayMood, dayFocus };
  }, [selectedDate, tasks, journal, learning, moods, focusSessions]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Calendar Grid */}
        <section className="xl:col-span-8 glass-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{monthLabel}</h2>
              <p className="text-xs text-[#9299AD]">
                Select any date to inspect tasks, journal reflections, learning, mood, and focus.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setYear(now.getFullYear());
                  setMonth(now.getMonth());
                  setSelectedDate(today);
                }}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-[#9299AD]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-violet-400" /> Tasks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-fuchsia-400" /> Journal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Learning
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-400" /> Focus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Mood
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-[11px] font-medium text-[#9299AD] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            {matrix.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {week.map((iso, dIdx) => {
                  if (!iso) return <div key={dIdx} className="min-h-[60px] sm:min-h-[78px]" />;
                  const tCount = tasks.filter((t) => t.dueDate === iso).length;
                  const jCount = journal.filter((j) => j.date === iso).length;
                  const lCount = learning.filter((l) => l.date === iso).length;
                  const fCount = focusSessions.filter((s) => s.date === iso && s.completed).length;
                  const mEntry = moods.find((m) => m.date === iso);

                  const isToday = iso === today;
                  const isSelected = iso === selectedDate;

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      className={`min-h-[48px] sm:min-h-[72px] md:min-h-[78px] flex flex-col items-start justify-between rounded-xl sm:rounded-2xl border p-1.5 sm:p-2 text-left transition touch-btn ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 shadow-glow-sm'
                          : isToday
                          ? 'border-[var(--accent-tertiary)]/60 bg-white/[0.06]'
                          : 'border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold ${
                          isToday ? 'text-[var(--accent-tertiary)]' : 'text-white'
                        }`}
                      >
                        {Number(iso.slice(8, 10))}
                      </span>

                      <div className="flex flex-wrap gap-1 w-full">
                        {tCount > 0 && (
                          <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-violet-400" title={`${tCount} task(s)`} />
                        )}
                        {jCount > 0 && (
                          <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-fuchsia-400" title={`${jCount} journal entry(ies)`} />
                        )}
                        {lCount > 0 && (
                          <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-400" title={`${lCount} learning note(s)`} />
                        )}
                        {fCount > 0 && (
                          <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-cyan-400" title={`${fCount} focus session(s)`} />
                        )}
                        {mEntry && (
                          <span
                            className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full"
                            style={{ backgroundColor: MOOD_META[mEntry.mood].dot }}
                            title={`Mood: ${mEntry.mood}`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        {/* Selected Day Activity Drawer */}
        <aside className="xl:col-span-4 glass-card p-5 sm:p-6 space-y-5 h-fit">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-tertiary)]">
              Daily Overview
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              {formatDisplayDate(selectedDate)}
            </h3>
          </div>

          {/* Mood */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Smile className="h-3.5 w-3.5" /> Mood
              </span>
              <Link to="/mood" className="text-[11px] text-[#9299AD] hover:text-white">Open</Link>
            </div>
            {dayData.dayMood ? (
              <p className="text-sm text-white">
                <span className="font-semibold">{dayData.dayMood.mood}</span>
                {dayData.dayMood.note ? ` — ${dayData.dayMood.note}` : ''}
              </p>
            ) : (
              <p className="text-xs text-[#9299AD]">No mood logged on this day.</p>
            )}
          </div>

          {/* Tasks */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300">
                <CheckSquare className="h-3.5 w-3.5" /> Tasks ({dayData.dayTasks.length})
              </span>
              <Link to="/tasks" className="text-[11px] text-[#9299AD] hover:text-white">Manage</Link>
            </div>
            {dayData.dayTasks.length > 0 ? (
              <ul className="space-y-1.5">
                {dayData.dayTasks.map((t) => (
                  <li key={t.id} className={`text-xs ${t.completed ? 'line-through text-[#9299AD]' : 'text-white'}`}>
                    • {t.title}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#9299AD]">No tasks due on this date.</p>
            )}
          </div>

          {/* Focus */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                <Timer className="h-3.5 w-3.5" /> Focus ({dayData.dayFocus.length})
              </span>
              <Link to="/focus" className="text-[11px] text-[#9299AD] hover:text-white">Timer</Link>
            </div>
            {dayData.dayFocus.length > 0 ? (
              <p className="text-xs text-white">
                {dayData.dayFocus.reduce((sum, s) => sum + s.durationMinutes, 0)} total minutes logged
              </p>
            ) : (
              <p className="text-xs text-[#9299AD]">No focus sessions on this day.</p>
            )}
          </div>

          {/* Journal */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fuchsia-300">
                <BookOpen className="h-3.5 w-3.5" /> Journal ({dayData.dayJournal.length})
              </span>
              <Link to="/journal" className="text-[11px] text-[#9299AD] hover:text-white">Write</Link>
            </div>
            {dayData.dayJournal.length > 0 ? (
              <ul className="space-y-1">
                {dayData.dayJournal.map((j) => (
                  <li key={j.id} className="text-xs text-white truncate">• {j.title}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#9299AD]">No journal entry for this date.</p>
            )}
          </div>

          {/* Learning */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <GraduationCap className="h-3.5 w-3.5" /> Learning ({dayData.dayLearning.length})
              </span>
              <Link to="/learning" className="text-[11px] text-[#9299AD] hover:text-white">Log</Link>
            </div>
            {dayData.dayLearning.length > 0 ? (
              <ul className="space-y-1">
                {dayData.dayLearning.map((l) => (
                  <li key={l.id} className="text-xs text-white truncate">• {l.topic}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#9299AD]">No learning notes on this day.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
