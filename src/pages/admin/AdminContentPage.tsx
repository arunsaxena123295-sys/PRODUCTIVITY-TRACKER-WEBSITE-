import React, { useEffect, useState } from 'react';
import { Eye, Plus, Rocket, Save, Trash2 } from 'lucide-react';
import { PublicWebsiteContent } from '../../types/admin';
import { usePublicConfig } from '../../context/PublicConfigContext';
import { useToast } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';

export const AdminContentPage: React.FC = () => {
  const { refreshPublicConfig } = usePublicConfig();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<PublicWebsiteContent | null>(null);
  const [publishedAt, setPublishedAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    fetch('/api/admin/content', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.draftContent) {
          setDraft(data.draftContent);
          setPublishedAt(data.contentPublishedAt || '');
        }
      })
      .catch(() => {
        showToast('Failed to load content', { variant: 'error' });
      });
  }, [showToast]);

  const handleSave = async (publish: boolean) => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ content: draft, publish }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not save content');
      }
      const data = await res.json();
      setDraft(data.draftContent);
      setPublishedAt(data.contentPublishedAt);
      if (publish) {
        await refreshPublicConfig();
        showToast('Content published live', { description: 'Public website updated immediately.' });
      } else {
        showToast('Draft saved', { variant: 'info' });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!draft) {
    return <div className="glass-card p-6 text-sm text-[#9299AD]">Loading website content...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">Website Content</h2>
          <p className="mt-1 text-xs sm:text-sm text-[#9299AD]">
            Last published: {publishedAt ? new Date(publishedAt).toLocaleString() : '—'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="touch-btn inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="gradient-btn touch-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" /> Publish Live
          </button>
        </div>
      </section>

      {/* Hero Copy */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Hero & Brand</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Website Title</label>
            <input
              type="text"
              value={draft.websiteTitle}
              onChange={(e) => setDraft({ ...draft, websiteTitle: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Tagline</label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Hero Headline Line 1</label>
            <input
              type="text"
              value={draft.heroHeadingLine1}
              onChange={(e) => setDraft({ ...draft, heroHeadingLine1: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Hero Headline Line 2 (Gradient)</label>
            <input
              type="text"
              value={draft.heroHeadingLine2}
              onChange={(e) => setDraft({ ...draft, heroHeadingLine2: e.target.value })}
              className="glass-input"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-[#9299AD]">Hero Description</label>
          <textarea
            rows={3}
            value={draft.heroDescription}
            onChange={(e) => setDraft({ ...draft, heroDescription: e.target.value })}
            className="glass-input resize-none"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Primary CTA Button</label>
            <input
              type="text"
              value={draft.heroPrimaryCta}
              onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Secondary CTA Button</label>
            <input
              type="text"
              value={draft.heroSecondaryCta}
              onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })}
              className="glass-input"
            />
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">Final CTA & Footer</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Final CTA Heading</label>
            <input
              type="text"
              value={draft.finalCtaHeading}
              onChange={(e) => setDraft({ ...draft, finalCtaHeading: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Final CTA Gradient Highlight</label>
            <input
              type="text"
              value={draft.finalCtaHighlight}
              onChange={(e) => setDraft({ ...draft, finalCtaHighlight: e.target.value })}
              className="glass-input"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-[#9299AD]">Final CTA Description</label>
          <textarea
            rows={2}
            value={draft.finalCtaDescription}
            onChange={(e) => setDraft({ ...draft, finalCtaDescription: e.target.value })}
            className="glass-input resize-none"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Final CTA Button Text</label>
            <input
              type="text"
              value={draft.finalCtaButton}
              onChange={(e) => setDraft({ ...draft, finalCtaButton: e.target.value })}
              className="glass-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#9299AD]">Footer Text</label>
            <input
              type="text"
              value={draft.footerText}
              onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
              className="glass-input"
            />
          </div>
        </div>
      </section>

      {/* Motivational Quotes */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-white">Motivational Quotes</h3>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                quotes: [...draft.quotes, { text: '', author: 'FLOWSPACE Daily' }],
              })
            }
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" /> Add Quote
          </button>
        </div>
        <div className="space-y-3">
          {draft.quotes.map((q, idx) => (
            <div key={idx} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={q.text}
                  onChange={(e) => {
                    const next = [...draft.quotes];
                    next[idx] = { ...q, text: e.target.value };
                    setDraft({ ...draft, quotes: next });
                  }}
                  placeholder="Enter motivational quote..."
                  className="glass-input py-2 text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      quotes: draft.quotes.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Remove quote"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[#9299AD] hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={q.author}
                onChange={(e) => {
                  const next = [...draft.quotes];
                  next[idx] = { ...q, author: e.target.value };
                  setDraft({ ...draft, quotes: next });
                }}
                placeholder="Author"
                className="glass-input py-1.5 text-xs max-w-xs"
              />
            </div>
          ))}
        </div>
      </section>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Draft Hero Preview" maxWidth="max-w-2xl">
        <div className="rounded-2xl border border-white/10 bg-[#080B16] p-6 sm:p-10 text-center space-y-4">
          <span className="inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-[#cbd2e6]">
            {draft.tagline}
          </span>
          <h4 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            <span className="text-white">{draft.heroHeadingLine1}</span>
            <br />
            <span className="gradient-text">{draft.heroHeadingLine2}</span>
          </h4>
          <p className="mx-auto max-w-lg text-sm text-[#9299AD]">{draft.heroDescription}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <span className="gradient-btn rounded-xl px-5 py-2 text-xs font-semibold">{draft.heroPrimaryCta}</span>
            <span className="rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-semibold text-white">
              {draft.heroSecondaryCta}
            </span>
          </div>
          <p className="pt-4 border-t border-white/[0.08] text-[11px] text-[#9299AD]">{draft.footerText}</p>
        </div>
      </Modal>
    </div>
  );
};
