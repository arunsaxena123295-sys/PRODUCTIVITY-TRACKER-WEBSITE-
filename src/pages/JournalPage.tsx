import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { JournalEntry, JournalPrompts } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { formatDisplayDate, getTodayISO } from '../utils/date';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

const EMPTY_PROMPTS: JournalPrompts = {
  wentWell: '',
  challenged: '',
  learned: '',
  improveTomorrow: '',
  gratefulFor: '',
};

const PROMPT_FIELDS: Array<{ key: keyof JournalPrompts; label: string; placeholder: string }> = [
  { key: 'wentWell', label: 'What went well today?', placeholder: 'Wins, progress, or moments that felt aligned...' },
  { key: 'challenged', label: 'What challenged me today?', placeholder: 'Obstacles, distractions, or tough decisions...' },
  { key: 'learned', label: 'What did I learn?', placeholder: 'A realization, skill, or perspective shift...' },
  { key: 'improveTomorrow', label: 'What can I improve tomorrow?', placeholder: 'One small adjustment to test tomorrow...' },
  { key: 'gratefulFor', label: 'What am I grateful for?', placeholder: 'People, opportunities, or simple moments...' },
];

export const JournalPage: React.FC = () => {
  const { journal, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useFlow();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [viewing, setViewing] = useState<JournalEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [content, setContent] = useState('');
  const [prompts, setPrompts] = useState<JournalPrompts>(EMPTY_PROMPTS);
  const [formError, setFormError] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setDate(getTodayISO());
    setContent('');
    setPrompts(EMPTY_PROMPTS);
    setFormError('');
    setEditorOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setDate(entry.date);
    setContent(entry.content);
    setPrompts({ ...EMPTY_PROMPTS, ...entry.prompts });
    setFormError('');
    setEditorOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const hasPromptContent = Object.values(prompts).some((v) => v.trim().length > 0);
    if (!title.trim() && !content.trim() && !hasPromptContent) {
      setFormError('Write a title, reflection, or answer at least one prompt before saving.');
      return;
    }
    const finalTitle = title.trim() || `Reflection — ${formatDisplayDate(date)}`;
    if (editing) {
      updateJournalEntry(editing.id, {
        title: finalTitle,
        date,
        content: content.trim(),
        prompts,
      });
      showToast('Journal entry updated');
    } else {
      addJournalEntry({
        title: finalTitle,
        date,
        content: content.trim(),
        prompts,
      });
      showToast('Journal entry saved');
    }
    setEditorOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...journal]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((entry) => {
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          Object.values(entry.prompts).some((v) => v.toLowerCase().includes(q))
        );
      });
  }, [journal, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Daily Journal</h2>
          <p className="mt-1 text-sm text-[#9299AD]">
            A calm, distraction-free space for honest daily reflection ({journal.length} entries saved).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="gradient-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Write Entry
        </button>
      </section>

      {/* Search */}
      {journal.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299AD]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal entries and reflection prompts..."
            className="glass-input pl-10"
          />
        </div>
      )}

      {/* Entries Grid */}
      {filtered.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => {
            const answeredCount = Object.values(entry.prompts).filter((v) => v.trim().length > 0).length;
            return (
              <article
                key={entry.id}
                className="glass-card glow-border flex flex-col justify-between p-5 sm:p-6 transition hover:bg-white/[0.06]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-tertiary)]">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDisplayDate(entry.date)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        aria-label={`Edit ${entry.title}`}
                        className="rounded-lg p-1.5 text-[#9299AD] transition hover:bg-white/10 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(entry)}
                        aria-label={`Delete ${entry.title}`}
                        className="rounded-lg p-1.5 text-[#9299AD] transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3
                    onClick={() => setViewing(entry)}
                    className="mt-2.5 cursor-pointer font-display text-lg font-semibold text-white hover:text-[var(--accent-primary)] transition"
                  >
                    {entry.title}
                  </h3>

                  {entry.content ? (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#9299AD]">
                      {entry.content}
                    </p>
                  ) : entry.prompts.wentWell ? (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#9299AD]">
                      {entry.prompts.wentWell}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#9299AD]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    {answeredCount}/5 reflection prompts
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewing(entry)}
                    className="text-xs font-medium text-[var(--accent-tertiary)] hover:underline"
                  >
                    Read full entry
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <EmptyState
          icon={BookOpen}
          title={journal.length === 0 ? 'Start your reflection practice' : 'No entries match your search'}
          description={
            journal.length === 0
              ? 'Write freely or follow the 5 daily reflection prompts to build clarity and self-awareness.'
              : 'Try a different keyword.'
          }
          actionLabel={journal.length === 0 ? 'Write First Entry' : undefined}
          onAction={journal.length === 0 ? openNew : undefined}
        />
      )}

      {/* Distraction-Free Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit Journal Entry' : 'New Daily Reflection'}
        subtitle={formatDisplayDate(date)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="journal-title" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Title
              </label>
              <input
                id="journal-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Give today a headline..."
                className="glass-input"
                maxLength={120}
              />
            </div>
            <div>
              <label htmlFor="journal-date" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Date
              </label>
              <input
                id="journal-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="glass-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="journal-content" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Freeform Thoughts
            </label>
            <textarea
              id="journal-content"
              rows={5}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Clear your mind here. Write whatever is present..."
              className="glass-input leading-relaxed"
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
              Daily Reflection Prompts
            </p>
            {PROMPT_FIELDS.map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-xs font-medium text-white/90">
                  {field.label}
                </label>
                <textarea
                  rows={2}
                  value={prompts[field.key]}
                  onChange={(e) =>
                    setPrompts((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="glass-input resize-none text-sm"
                />
              </div>
            ))}
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white hover:bg-white/10"
            >
              Cancel
            </button>
            <button type="submit" className="gradient-btn rounded-xl px-6 py-2 text-sm font-semibold">
              {editing ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reading View Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.title}
        subtitle={viewing ? formatDisplayDate(viewing.date) : undefined}
        maxWidth="max-w-2xl"
      >
        {viewing && (
          <div className="space-y-5">
            {viewing.content && (
              <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-white/90">
                {viewing.content}
              </p>
            )}
            <div className="space-y-3 border-t border-white/[0.08] pt-4">
              {PROMPT_FIELDS.map((field) => {
                const val = viewing.prompts[field.key];
                if (!val?.trim()) return null;
                return (
                  <div key={field.key} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                    <p className="text-xs font-medium text-[var(--accent-tertiary)]">{field.label}</p>
                    <p className="mt-1 text-sm leading-relaxed text-white/90 whitespace-pre-wrap">{val}</p>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  openEdit(target);
                }}
                className="gradient-btn rounded-xl px-4 py-2 text-sm font-medium"
              >
                Edit Entry
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteJournalEntry(deleteTarget.id);
            showToast('Journal entry deleted', { variant: 'info' });
          }
        }}
        title="Delete journal entry?"
        description={`Permanently delete "${deleteTarget?.title ?? ''}" from this browser?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
