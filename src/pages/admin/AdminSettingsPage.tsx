import React, { useEffect, useState } from 'react';
import { AlertTriangle, Save } from 'lucide-react';
import { PublicSiteSettings } from '../../types/admin';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { THEME_OPTIONS } from '../../components/profile/ProfileModal';
import { useToast } from '../../components/ui/Toast';

export const AdminSettingsPage: React.FC = () => {
  const { refreshPublicConfig } = usePublicConfig();
  const { showToast } = useToast();
  const [settings, setSettings] = useState<PublicSiteSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/settings', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.settings) setSettings(data.settings);
      })
      .catch(() => showToast('Failed to load settings', { variant: 'error' }));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error('Could not save settings');
      const data = await res.json();
      setSettings(data.settings);
      await refreshPublicConfig();
      showToast('General settings updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="glass-card p-6 text-sm text-[#9299AD]">Loading settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Maintenance Mode */}
      <section className={`glass-card p-5 sm:p-6 space-y-4 border ${settings.maintenanceMode ? 'border-amber-400/40' : 'border-white/[0.08]'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Maintenance Mode</h2>
              <p className="text-xs text-[#9299AD]">
                Displays a dedicated maintenance page to public visitors while keeping the Admin Panel accessible.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.maintenanceMode}
            onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              settings.maintenanceMode ? 'border-transparent bg-amber-400' : 'border-white/15 bg-white/[0.08]'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.maintenanceMode ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-[#9299AD]">Maintenance Message</label>
          <textarea
            rows={2}
            value={settings.maintenanceMessage}
            onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
            className="glass-input resize-none text-sm"
          />
        </div>
      </section>

      {/* General & Analytics */}
      <section className="glass-card p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-white">Site Configuration</h3>
        <div>
          <label className="mb-1.5 block text-xs text-[#9299AD]">Website Title</label>
          <input
            type="text"
            value={settings.websiteTitle}
            onChange={(e) => setSettings({ ...settings, websiteTitle: e.target.value })}
            className="glass-input max-w-md"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs text-[#9299AD]">Default Public Theme</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSettings({ ...settings, defaultTheme: t.id })}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                  settings.defaultTheme === t.id
                    ? 'border-[var(--accent-primary)]/70 bg-white/[0.08] shadow-glow-sm'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <span className="h-8 w-8 shrink-0 rounded-lg border border-white/15" style={{ background: t.swatch }} />
                <div>
                  <p className="text-sm font-medium text-white">{t.name}</p>
                  <p className="text-[11px] text-[#9299AD]">{t.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
          <div>
            <p className="text-sm font-medium text-white">Privacy-Respecting Analytics</p>
            <p className="text-xs text-[#9299AD]">
              Record anonymous page views & module usage only. Never collects personal tasks, journal, or mood entries.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.analyticsEnabled}
            onClick={() => setSettings({ ...settings, analyticsEnabled: !settings.analyticsEnabled })}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              settings.analyticsEnabled ? 'border-transparent gradient-btn' : 'border-white/15 bg-white/[0.08]'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.analyticsEnabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="gradient-btn touch-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save General Settings
          </button>
        </div>
      </section>
    </form>
  );
};
