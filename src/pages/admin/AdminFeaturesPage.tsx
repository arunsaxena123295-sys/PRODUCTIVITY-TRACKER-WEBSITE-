import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Save } from 'lucide-react';
import { PublicFeatureConfig } from '../../types/admin';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../components/ui/Toast';

export const AdminFeaturesPage: React.FC = () => {
  const { refreshPublicConfig } = usePublicConfig();
  const { showToast } = useToast();
  const [features, setFeatures] = useState<PublicFeatureConfig[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/features', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.features)) setFeatures(data.features);
      })
      .catch(() => showToast('Failed to load features', { variant: 'error' }));
  }, [showToast]);

  const move = (idx: number, delta: number) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= features.length) return;
    const copy = [...features];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setFeatures(copy.map((f, i) => ({ ...f, order: i })));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/features', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ features }),
      });
      if (!res.ok) throw new Error('Failed to save feature settings');
      const data = await res.json();
      setFeatures(data.features);
      await refreshPublicConfig();
      showToast('Feature configuration saved', {
        description: 'Public visibility updated without deleting any user data.',
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">Feature Management</h2>
          <p className="mt-1 text-xs sm:text-sm text-[#9299AD]">
            Control public module visibility, labels, descriptions, and display order. Disabling a module never deletes user localStorage data.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="gradient-btn touch-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          Save Order & Flags
        </button>
      </section>

      <section className="space-y-3">
        {features.map((feature, idx) => (
          <div key={feature.id} className="glass-card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-white/[0.06] px-2 py-1 font-mono text-[11px] text-[#9299AD]">
                  #{idx + 1}
                </span>
                <span className="font-mono text-xs text-[var(--accent-tertiary)]">{feature.id}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                    feature.enabled
                      ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {feature.enabled ? 'Visible' : 'Paused'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === features.length - 1}
                  aria-label="Move down"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9299AD] hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={feature.enabled}
                  onClick={() =>
                    setFeatures((prev) =>
                      prev.map((f) => (f.id === feature.id ? { ...f, enabled: !f.enabled } : f))
                    )
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
                    feature.enabled ? 'border-transparent gradient-btn' : 'border-white/15 bg-white/[0.08]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      feature.enabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-[11px] text-[#9299AD]">Label</label>
                <input
                  type="text"
                  value={feature.label}
                  onChange={(e) =>
                    setFeatures((prev) =>
                      prev.map((f) => (f.id === feature.id ? { ...f, label: e.target.value } : f))
                    )
                  }
                  className="glass-input py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] text-[#9299AD]">Description</label>
                <input
                  type="text"
                  value={feature.description}
                  onChange={(e) =>
                    setFeatures((prev) =>
                      prev.map((f) => (f.id === feature.id ? { ...f, description: e.target.value } : f))
                    )
                  }
                  className="glass-input py-2 text-sm"
                />
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
