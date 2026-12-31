import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Save, Sparkles, XCircle } from 'lucide-react';
import { AdminAIConfig } from '../../types/admin';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../components/ui/Toast';

export const AdminAIPage: React.FC = () => {
  const { refreshPublicConfig } = usePublicConfig();
  const { showToast } = useToast();

  const [config, setConfig] = useState<AdminAIConfig | null>(null);
  const [status, setStatus] = useState<{ openaiKeySet: boolean; geminiKeySet: boolean; activeMode?: string }>({
    openaiKeySet: false,
    geminiKeySet: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/ai-config', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.config) setConfig(data.config);
        if (data?.status) setStatus(data.status);
      })
      .catch(() => showToast('Failed to load AI configuration', { variant: 'error' }));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/ai-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error('Could not update AI configuration');
      const data = await res.json();
      setConfig(data.config);
      if (data.status) setStatus(data.status);
      await refreshPublicConfig();
      showToast('FLOW AI configuration saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!config) {
    return <div className="glass-card p-6 text-sm text-[#9299AD]">Loading AI configuration...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="glass-card p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-btn">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Server API Integration Status</h2>
            <p className="text-xs text-[#9299AD]">
              Raw API keys live exclusively in server environment variables and are never sent to browsers.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { name: 'OPENAI_API_KEY', set: status.openaiKeySet },
            { name: 'GEMINI_API_KEY', set: status.geminiKeySet },
          ].map((k) => (
            <div
              key={k.name}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs"
            >
              <code className="text-white/90">{k.name}</code>
              {k.set ? (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#9299AD]">
                  <XCircle className="h-3.5 w-3.5" /> Not set
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <form onSubmit={handleSave} className="glass-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h3 className="font-display text-lg font-semibold text-white">Enable FLOW AI</h3>
              <p className="text-xs text-[#9299AD]">Pause or resume the AI assistant across the public app.</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.enabled}
            onClick={() => setConfig({ ...config, enabled: !config.enabled })}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              config.enabled ? 'border-transparent gradient-btn' : 'border-white/15 bg-white/[0.08]'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                config.enabled ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Active Provider</label>
            <select
              value={config.provider}
              onChange={(e) => setConfig({ ...config, provider: e.target.value as AdminAIConfig['provider'] })}
              className="glass-input"
            >
              <option value="auto">Auto (OpenAI → Gemini → Demo)</option>
              <option value="openai">OpenAI</option>
              <option value="gemini">Google Gemini</option>
              <option value="demo">Force Demo Mode</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">OpenAI Model</label>
            <input
              type="text"
              value={config.openaiModel}
              onChange={(e) => setConfig({ ...config, openaiModel: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Gemini Model</label>
            <input
              type="text"
              value={config.geminiModel}
              onChange={(e) => setConfig({ ...config, geminiModel: e.target.value })}
              className="glass-input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-[#9299AD]">System Instructions</label>
          <textarea
            rows={7}
            value={config.systemInstructions}
            onChange={(e) => setConfig({ ...config, systemInstructions: e.target.value })}
            className="glass-input leading-relaxed text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="gradient-btn touch-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save AI Configuration
          </button>
        </div>
      </form>
    </div>
  );
};
