import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Database,
  Download,
  Palette,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useFlow } from '../context/FlowContext';
import { THEME_OPTIONS } from '../components/profile/ProfileModal';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { FlowSpaceSnapshot } from '../types/flowspace';

export const SettingsPage: React.FC = () => {
  const {
    profile,
    saveProfile,
    preferences,
    updatePreferences,
    activeTheme,
    tasks,
    focusSessions,
    moods,
    journal,
    learning,
    exportData,
    importData,
    loadOptionalSampleWorkspace,
    clearAllData,
  } = useFlow();
  const { showToast } = useToast();
  const importRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile?.fullName ?? '');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false);

  const handleSaveDisplayName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      showToast('Please enter a display name', { variant: 'error' });
      return;
    }
    saveProfile({
      fullName: trimmed,
      avatarDataUrl: profile?.avatarDataUrl ?? null,
      bio: profile?.bio ?? '',
      currentGoal: profile?.currentGoal ?? '',
      interests: profile?.interests ?? [],
      theme: activeTheme,
    });
    showToast('Display name saved');
  };

  const handleExport = () => {
    const snapshot = exportData();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flowspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Personal data exported', { description: 'Saved as a portable JSON backup.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<FlowSpaceSnapshot>;
      importData(parsed);
      if (parsed.profile?.fullName) setDisplayName(parsed.profile.fullName);
      showToast('Backup restored', { description: 'All saved records updated from file.' });
    } catch {
      showToast('Invalid backup file', { description: 'Please choose a valid FLOWSPACE JSON export.', variant: 'error' });
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const totalItems =
    tasks.length + focusSessions.length + moods.length + journal.length + learning.length;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Quick Profile & Display Name */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 border border-violet-400/25">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Profile Information</h2>
              <p className="text-xs text-[#9299AD]">Optional local display name — no login or account settings.</p>
            </div>
          </div>
          <Link to="/profile" className="text-xs font-medium text-[var(--accent-tertiary)] hover:underline">
            Full Profile Editor
          </Link>
        </div>

        <form onSubmit={handleSaveDisplayName} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
            className="glass-input flex-1"
            maxLength={60}
          />
          <button type="submit" className="gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold">
            Save Name
          </button>
        </form>
      </section>

      {/* Theme Settings */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
            <Palette className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Theme & Glow Palette</h2>
            <p className="text-xs text-[#9299AD]">Customize accents across cards, rings, and buttons.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_OPTIONS.map((t) => {
            const active = activeTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  updatePreferences({ theme: t.id });
                  showToast(`Theme set to ${t.name}`, { variant: 'info' });
                }}
                className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[var(--accent-primary)]/70 bg-white/[0.08] shadow-glow-sm'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className="h-10 w-10 shrink-0 rounded-xl border border-white/15"
                  style={{ background: t.swatch }}
                />
                <div>
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-[#9299AD]">{t.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Targets & Notification Preferences */}
      <section className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
            <Bell className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Focus Targets & Preferences</h2>
            <p className="text-xs text-[#9299AD]">Configure your daily progress ring and timer defaults.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="mb-1 block text-xs text-[#9299AD]">Daily Task Target</label>
            <input
              type="number"
              min={1}
              max={30}
              value={preferences.dailyTaskTarget}
              onChange={(e) =>
                updatePreferences({ dailyTaskTarget: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })
              }
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#9299AD]">Daily Focus Goal (min)</label>
            <input
              type="number"
              min={15}
              max={600}
              step={15}
              value={preferences.dailyFocusTargetMinutes}
              onChange={(e) =>
                updatePreferences({
                  dailyFocusTargetMinutes: Math.max(15, Math.min(600, Number(e.target.value) || 25)),
                })
              }
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#9299AD]">Pomodoro Length (min)</label>
            <input
              type="number"
              min={5}
              max={90}
              value={preferences.pomodoroMinutes}
              onChange={(e) =>
                updatePreferences({ pomodoroMinutes: Math.max(5, Math.min(90, Number(e.target.value) || 25)) })
              }
              className="glass-input"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-white/[0.08]">
          {[
            {
              label: 'In-app toast notifications',
              sub: 'Show confirmations when tasks, moods, or reflections are saved.',
              checked: preferences.notificationsEnabled,
              onToggle: () => updatePreferences({ notificationsEnabled: !preferences.notificationsEnabled }),
            },
            {
              label: 'Focus completion chime',
              sub: 'Play a gentle audio tone when your Pomodoro or custom timer finishes.',
              checked: preferences.soundEnabled,
              onToggle: () => updatePreferences({ soundEnabled: !preferences.soundEnabled }),
            },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">{item.label}</p>
                <p className="text-xs text-[#9299AD]">{item.sub}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.checked}
                onClick={item.onToggle}
                className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
                  item.checked
                    ? 'border-transparent gradient-btn'
                    : 'border-white/15 bg-white/[0.08]'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    item.checked ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Data Management */}
      <section className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
            <Database className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Data Management</h2>
            <p className="text-xs text-[#9299AD]">
              {totalItems} total entry(ies) currently stored in localStorage. Structured for future cloud sync.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            <Download className="h-4 w-4 text-[var(--accent-tertiary)]" />
            Export Personal Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            <Upload className="h-4 w-4 text-[var(--accent-primary)]" />
            Import Backup
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />

          <button
            type="button"
            onClick={() => setConfirmSampleOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-2.5 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <Sparkles className="h-4 w-4" />
            Load Sample Data
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmSampleOpen}
        onClose={() => setConfirmSampleOpen(false)}
        danger={false}
        onConfirm={() => {
          loadOptionalSampleWorkspace();
          showToast('Sample workspace loaded', {
            description: 'Explore charts & FLOW AI — you can clear anytime in Settings.',
          });
        }}
        title="Load optional sample data?"
        description="This will populate example tasks, focus sessions, moods, journal entries, and learning notes so you can preview charts right away. Any existing entries in those lists will be replaced."
        confirmLabel="Load Samples"
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllData();
          setDisplayName('');
          showToast('All local data cleared', { variant: 'info' });
        }}
        title="Clear all FLOWSPACE data?"
        description="This permanently deletes your local profile, tasks, focus history, moods, journal entries, learning notes, and chat history from this browser. Export a backup first if you want to keep a copy."
        confirmLabel="Clear Everything"
      />
    </div>
  );
};
