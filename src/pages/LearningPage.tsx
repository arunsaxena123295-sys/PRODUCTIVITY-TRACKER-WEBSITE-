import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Edit3,
  GraduationCap,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { LearningCategory, LearningEntry } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { addDays, formatDisplayDate, getTodayISO } from '../utils/date';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

const LEARNING_CATEGORIES: LearningCategory[] = [
  'Technology',
  'Communication',
  'Business',
  'Personal Development',
  'Creativity',
  'Other',
];

const CAT_BADGE: Record<LearningCategory, string> = {
  Technology: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25',
  Communication: 'bg-violet-500/15 text-violet-300 border-violet-400/25',
  Business: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25',
  'Personal Development': 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
  Creativity: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/25',
  Other: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
};

export const LearningPage: React.FC = () => {
  const { learning, addLearningEntry, updateLearningEntry, deleteLearningEntry } = useFlow();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<LearningCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LearningEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearningEntry | null>(null);

  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<LearningCategory>('Technology');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTopic('');
    setCategory('Technology');
    setDescription('');
    setNotes('');
    setDate(getTodayISO());
    setError('');
    setModalOpen(true);
  };

  const openEdit = (entry: LearningEntry) => {
    setEditing(entry);
    setTopic(entry.topic);
    setCategory(entry.category);
    setDescription(entry.description);
    setNotes(entry.notes);
    setDate(entry.date);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Topic name is required.');
      return;
    }
    if (editing) {
      updateLearningEntry(editing.id, {
        topic: topic.trim(),
        category,
        description: description.trim(),
        notes: notes.trim(),
        date,
      });
      showToast('Learning note updated');
    } else {
      addLearningEntry({
        topic: topic.trim(),
        category,
        description: description.trim(),
        notes: notes.trim(),
        date,
      });
      showToast('Learning entry saved');
    }
    setModalOpen(false);
  };

  const stats = useMemo(() => {
    const today = getTodayISO();
    const weekStart = addDays(today, -6);
    const thisWeek = learning.filter((l) => l.date >= weekStart && l.date <= today).length;
    const uniqueCategories = new Set(learning.map((l) => l.category)).size;
    return { total: learning.length, thisWeek, uniqueCategories };
  }, [learning]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...learning]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((item) => {
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          item.topic.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q)
        );
      });
  }, [learning, search, categoryFilter]);

  return (
    <div className="space-y-6">
      {/* Header + Weekly Stats */}
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">What I Learned Today</h2>
          <p className="mt-1 text-sm text-[#9299AD]">
            Capture daily insights, skills, and key takeaways so nothing valuable slips away.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="gradient-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Log Learning
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <p className="text-xs text-[#9299AD]">Total Learning Entries</p>
          <p className="mt-2 font-display text-3xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-[#9299AD]">Learned This Week</p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--accent-tertiary)]">
            {stats.thisWeek}
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs text-[#9299AD]">Categories Explored</p>
          <p className="mt-2 font-display text-3xl font-bold text-[var(--accent-primary)]">
            {stats.uniqueCategories}
          </p>
        </div>
      </section>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299AD]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, descriptions, or notes..."
            className="glass-input pl-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as LearningCategory | 'All')}
          className="glass-input sm:w-56"
          aria-label="Filter learning by category"
        >
          <option value="All">All Categories</option>
          {LEARNING_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Cards Grid */}
      {filtered.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article key={item.id} className="glass-card glow-border flex flex-col p-5 transition hover:bg-white/[0.06]">
              <div className="flex items-start justify-between gap-3">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${CAT_BADGE[item.category]}`}>
                  {item.category}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.topic}`}
                    className="rounded-lg p-1.5 text-[#9299AD] hover:bg-white/10 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.topic}`}
                    className="rounded-lg p-1.5 text-[#9299AD] hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="mt-3 font-display text-lg font-semibold text-white">{item.topic}</h3>
              {item.description && (
                <p className="mt-1.5 text-sm leading-relaxed text-[#9299AD]">{item.description}</p>
              )}
              {item.notes && (
                <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    Key Notes
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-white/85">
                    {item.notes}
                  </p>
                </div>
              )}

              <div className="mt-auto pt-4 flex items-center gap-1.5 text-xs text-[#9299AD]">
                <Calendar className="h-3.5 w-3.5" />
                {formatDisplayDate(item.date)}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState
          icon={GraduationCap}
          title={learning.length === 0 ? 'Build your personal knowledge log' : 'No learning entries found'}
          description={
            learning.length === 0
              ? 'Save concepts, articles, books, or lessons you pick up each day.'
              : 'Try clearing your search or selecting another category.'
          }
          actionLabel={learning.length === 0 ? 'Add First Learning Note' : undefined}
          onAction={learning.length === 0 ? openCreate : undefined}
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Learning Entry' : 'Add Learning Entry'}
        subtitle="Summarize what clicked so future-you can apply it."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="learn-topic" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Topic Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="learn-topic"
              type="text"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Dynamic programming memoization"
              className="glass-input"
              maxLength={120}
              autoFocus
            />
            {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="learn-cat" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Category
              </label>
              <select
                id="learn-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as LearningCategory)}
                className="glass-input"
              >
                {LEARNING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="learn-date" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Date
              </label>
              <input
                id="learn-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="glass-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="learn-desc" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Description
            </label>
            <textarea
              id="learn-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you explore or discover?"
              className="glass-input resize-none"
            />
          </div>

          <div>
            <label htmlFor="learn-notes" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Important Notes & Takeaways
            </label>
            <textarea
              id="learn-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key facts, mental models, or how you'll apply this..."
              className="glass-input resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white hover:bg-white/10"
            >
              Cancel
            </button>
            <button type="submit" className="gradient-btn rounded-xl px-6 py-2 text-sm font-semibold">
              {editing ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteLearningEntry(deleteTarget.id);
            showToast('Learning entry deleted', { variant: 'info' });
          }
        }}
        title="Delete learning entry?"
        description={`Remove "${deleteTarget?.topic ?? ''}" permanently?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
