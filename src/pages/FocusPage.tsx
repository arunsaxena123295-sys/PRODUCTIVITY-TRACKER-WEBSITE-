import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FocusModeType } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { formatDuration, formatTimerClock, getTodayISO } from '../utils/date';
import { playCompletionChime } from '../utils/audio';
import { CircularProgress } from '../components/ui/CircularProgress';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

export const FocusPage: React.FC = () => {
  const { focusSessions, addFocusSession, deleteFocusSession, preferences, updatePreferences } = useFlow();
  const { showToast } = useToast();

  const [mode, setMode] = useState<FocusModeType>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(40);
  const [sessionLabel, setSessionLabel] = useState('');
  const [running, setRunning] = useState(false);

  const getModeMinutes = useCallback(
    (m: FocusModeType) => {
      if (m === 'pomodoro') return preferences.pomodoroMinutes;
      if (m === 'shortBreak') return preferences.shortBreakMinutes;
      if (m === 'longBreak') return preferences.longBreakMinutes;
      return Math.max(1, Math.min(180, customMinutes));
    },
    [preferences, customMinutes]
  );

  const [secondsLeft, setSecondsLeft] = useState(() => preferences.pomodoroMinutes * 60);
  const [totalSeconds, setTotalSeconds] = useState(() => preferences.pomodoroMinutes * 60);
  const startedAtRef = useRef<string | null>(null);

  const switchMode = (nextMode: FocusModeType) => {
    setRunning(false);
    startedAtRef.current = null;
    const secs = getModeMinutes(nextMode) * 60;
    setMode(nextMode);
    setTotalSeconds(secs);
    setSecondsLeft(secs);
  };

  useEffect(() => {
    if (mode === 'custom' && !running) {
      const secs = Math.max(1, Math.min(180, customMinutes)) * 60;
      setTotalSeconds(secs);
      setSecondsLeft(secs);
    }
  }, [customMinutes, mode, running]);

  const finishSession = useCallback(() => {
    setRunning(false);
    const endedAt = new Date().toISOString();
    const durationMinutes = Math.max(1, Math.round(totalSeconds / 60));
    const labelMap: Record<FocusModeType, string> = {
      pomodoro: 'Pomodoro Focus',
      shortBreak: 'Short Break',
      longBreak: 'Long Break',
      custom: 'Custom Focus',
    };
    addFocusSession({
      mode,
      label: sessionLabel.trim() || labelMap[mode],
      durationMinutes,
      completed: true,
      date: getTodayISO(),
      startedAt: startedAtRef.current ?? endedAt,
      endedAt,
    });
    startedAtRef.current = null;
    if (preferences.soundEnabled) playCompletionChime();
    showToast('Session complete', {
      description: `${durationMinutes} min ${labelMap[mode]} saved to your history.`,
    });
  }, [addFocusSession, mode, preferences.soundEnabled, sessionLabel, showToast, totalSeconds]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, finishSession]);

  const handleStartPause = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(totalSeconds);
    }
    if (!running && !startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    startedAtRef.current = null;
    const secs = getModeMinutes(mode) * 60;
    setTotalSeconds(secs);
    setSecondsLeft(secs);
  };

  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;

  const stats = useMemo(() => {
    const today = getTodayISO();
    const workSessions = focusSessions.filter(
      (s) => s.completed && s.mode !== 'shortBreak' && s.mode !== 'longBreak'
    );
    const totalMinutes = workSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const todayMinutes = workSessions
      .filter((s) => s.date === today)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      totalSessions: focusSessions.length,
      completedSessions: workSessions.length,
      totalMinutes,
      todayMinutes,
    };
  }, [focusSessions]);

  const modes: Array<{ id: FocusModeType; label: string; min: string }> = [
    { id: 'pomodoro', label: 'Pomodoro', min: `${preferences.pomodoroMinutes}m` },
    { id: 'shortBreak', label: 'Short Break', min: `${preferences.shortBreakMinutes}m` },
    { id: 'longBreak', label: 'Long Break', min: `${preferences.longBreakMinutes}m` },
    { id: 'custom', label: 'Custom', min: `${customMinutes}m` },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Total Focus Sessions</span>
            <Timer className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">{stats.totalSessions}</p>
          <p className="mt-0.5 text-xs text-[#9299AD]">Including breaks & custom sprints</p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Total Focus Duration</span>
            <Clock className="h-4 w-4 text-[var(--accent-tertiary)]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {formatDuration(stats.totalMinutes)}
          </p>
          <p className="mt-0.5 text-xs text-[#9299AD]">
            {formatDuration(stats.todayMinutes)} completed today
          </p>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9299AD]">
            <span>Completed Deep Sessions</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">{stats.completedSessions}</p>
          <p className="mt-0.5 text-xs text-[#9299AD]">Saved locally in your browser</p>
        </div>
      </section>

      {/* Main Circular Timer */}
      <section className="glass-card-strong relative overflow-hidden p-6 sm:p-10 text-center">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full blur-[120px] transition-opacity duration-700 ${
            running ? 'opacity-35 animate-pulse-glow' : 'opacity-15'
          }`}
          style={{ background: 'var(--gradient-main)' }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Mode selector */}
          <div className="mb-7 inline-flex flex-wrap justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchMode(m.id)}
                className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                  mode === m.id
                    ? 'gradient-btn shadow-glow-sm'
                    : 'text-[#9299AD] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {m.label} <span className="opacity-75">({m.min})</span>
              </button>
            ))}
          </div>

          {mode === 'custom' && (
            <div className="mb-6 flex items-center gap-3">
              <label htmlFor="custom-min" className="text-xs text-[#9299AD]">
                Minutes:
              </label>
              <input
                id="custom-min"
                type="number"
                min={1}
                max={180}
                disabled={running}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))}
                className="glass-input w-24 py-1.5 text-center text-sm"
              />
            </div>
          )}

          {/* Circular Timer */}
          <CircularProgress
            value={progress}
            size={280}
            strokeWidth={13}
            id="focus-timer-ring"
            className="w-[218px] sm:w-[260px] md:w-[280px]"
          >
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-tertiary)]">
              {running ? 'In Flow' : secondsLeft === 0 ? 'Complete' : mode.replace(/([A-Z])/g, ' $1')}
            </span>
            <span className="mt-1 font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white tabular-nums">
              {formatTimerClock(secondsLeft)}
            </span>
            <span className="mt-1 max-w-[160px] truncate text-[11px] sm:text-xs text-[#9299AD]">
              {sessionLabel.trim() || 'Uninterrupted session'}
            </span>
          </CircularProgress>

          {/* Optional label */}
          <div className="mt-7 w-full max-w-sm">
            <input
              type="text"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              placeholder="What are you focusing on? (optional)"
              className="glass-input text-center text-sm"
              maxLength={60}
            />
          </div>

          {/* Controls */}
          <div className="mt-6 flex w-full max-w-sm items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timer"
              className="touch-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] text-white transition hover:bg-white/10 active:scale-95"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleStartPause}
              className="gradient-btn touch-btn inline-flex h-12 sm:h-14 flex-1 max-w-[200px] items-center justify-center gap-2 rounded-2xl px-5 sm:px-8 text-sm sm:text-base font-semibold"
            >
              {running ? (
                <>
                  <Pause className="h-5 w-5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  {secondsLeft < totalSeconds && secondsLeft > 0 ? 'Resume' : 'Start Focus'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
              aria-label={preferences.soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] text-white transition hover:bg-white/10 active:scale-95"
            >
              {preferences.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-[var(--accent-tertiary)]" />
              ) : (
                <VolumeX className="h-5 w-5 text-[#9299AD]" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Session History */}
      <section className="glass-card p-5 sm:p-6">
        <h3 className="mb-4 font-display text-lg font-semibold text-white">Session History</h3>
        {focusSessions.length > 0 ? (
          <div className="space-y-2.5">
            {focusSessions.slice(0, 12).map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{session.label}</p>
                  <p className="text-xs text-[#9299AD]">
                    {session.date} · {session.mode.replace(/([A-Z])/g, ' $1')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[var(--accent-tertiary)]/15 border border-[var(--accent-tertiary)]/25 px-3 py-1 text-xs font-medium text-[var(--accent-tertiary)]">
                    {session.durationMinutes} min
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      deleteFocusSession(session.id);
                      showToast('Session removed', { variant: 'info' });
                    }}
                    aria-label="Delete session"
                    className="rounded-lg p-1.5 text-[#9299AD] transition hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            compact
            icon={Timer}
            title="No focus sessions recorded yet"
            description="Complete a Pomodoro or custom timer above and your session log will automatically update."
          />
        )}
      </section>
    </div>
  );
};
