import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckSquare,
  Edit3,
  History,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Task, TaskCategory, TaskPriority } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { formatDisplayDate, getTodayISO } from '../utils/date';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';

const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];
const CATEGORIES: TaskCategory[] = ['Personal', 'Learning', 'Work', 'Projects', 'Other'];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  High: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
  Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
};

const CATEGORY_STYLES: Record<TaskCategory, string> = {
  Personal: 'bg-violet-500/15 text-violet-300 border-violet-400/20',
  Learning: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/20',
  Work: 'bg-blue-500/15 text-blue-300 border-blue-400/20',
  Projects: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/20',
  Other: 'bg-slate-500/15 text-slate-300 border-slate-400/20',
};

export const TasksPage: React.FC = () => {
  const { tasks, addTask, updateTask, toggleTask, deleteTask } = useFlow();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'active' | 'completed' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'All'>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setCategory('Personal');
    setDueDate(getTodayISO());
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setCategory(task.category);
    setDueDate(task.dueDate);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (editing) {
      updateTask(editing.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDate,
      });
      showToast('Task updated');
    } else {
      addTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDate,
      });
      showToast('Task added to your list');
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (tab === 'active' && t.completed) return false;
        if (tab === 'completed' && !t.completed) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (tab === 'completed') {
          return (b.completedAt ?? '').localeCompare(a.completedAt ?? '');
        }
        const rank = { High: 0, Medium: 1, Low: 2 };
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (rank[a.priority] !== rank[b.priority]) return rank[a.priority] - rank[b.priority];
        return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
      });
  }, [tasks, tab, search, priorityFilter, categoryFilter]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & progress summary */}
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Smart To-Do List</h2>
            <p className="mt-1 text-sm text-[#9299AD]">
              {completedCount} of {tasks.length} tasks completed ({pct}%)
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="gradient-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{ background: 'var(--gradient-main)' }}
          />
        </div>
      </section>

      {/* Filters & Search */}
      <section className="glass-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Tabs */}
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 self-start">
            {[
              { id: 'active', label: `Active (${tasks.length - completedCount})` },
              { id: 'completed', label: `History (${completedCount})`, icon: History },
              { id: 'all', label: `All (${tasks.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'active' | 'completed' | 'all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  tab === item.id
                    ? 'bg-white/[0.12] text-white shadow-sm'
                    : 'text-[#9299AD] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299AD]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="glass-input pl-9 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'All')}
              className="glass-input py-2 text-xs flex-1 sm:flex-none sm:w-auto min-w-[120px]"
              aria-label="Filter by priority"
            >
              <option value="All">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'All')}
              className="glass-input py-2 text-xs flex-1 sm:flex-none sm:w-auto min-w-[128px]"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Task List */}
      <section className="space-y-3">
        <AnimatePresence initial={false}>
          {filtered.length > 0 ? (
            filtered.map((task) => {
              const isOverdue = !task.completed && task.dueDate && task.dueDate < getTodayISO();
              return (
                <motion.article
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.22 }}
                  className={`glass-card flex items-start gap-4 p-4 sm:p-5 transition hover:bg-white/[0.06] ${
                    task.completed ? 'opacity-75' : ''
                  }`}
                >
                  {/* Animated Checkbox */}
                  <button
                    type="button"
                    onClick={() => {
                      toggleTask(task.id);
                      if (!task.completed) {
                        showToast('Task completed', { description: task.title });
                      }
                    }}
                    aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 active:scale-90 ${
                      task.completed
                        ? 'border-transparent gradient-btn'
                        : 'border-white/25 bg-white/[0.03] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <AnimatePresence>
                      {task.completed && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                        >
                          <Check className="h-3.5 w-3.5 text-white stroke-[3]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm sm:text-base font-semibold transition ${
                          task.completed ? 'line-through text-[#9299AD]' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${PRIORITY_STYLES[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${CATEGORY_STYLES[task.category]}`}
                      >
                        {task.category}
                      </span>
                    </div>
                    {task.description && (
                      <p className="mt-1.5 text-xs sm:text-sm text-[#9299AD] leading-relaxed">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[#9299AD]">
                      <span className={`inline-flex items-center gap-1 ${isOverdue ? 'text-rose-300 font-medium' : ''}`}>
                        <Calendar className="h-3 w-3" />
                        {isOverdue ? 'Overdue · ' : 'Due '}
                        {formatDisplayDate(task.dueDate)}
                      </span>
                      {task.completed && task.completedAt && (
                        <span className="text-emerald-300/80">
                          Completed {formatDisplayDate(task.completedAt.slice(0, 10))}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label={`Edit ${task.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#9299AD] transition hover:bg-white/10 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      aria-label={`Delete ${task.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#9299AD] transition hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.article>
              );
            })
          ) : (
            <EmptyState
              icon={CheckSquare}
              title={
                tasks.length === 0
                  ? 'Your task list is empty'
                  : 'No tasks match your filters'
              }
              description={
                tasks.length === 0
                  ? 'Capture your first task with a priority, category, and due date to start building daily momentum.'
                  : 'Try adjusting your search query or filter selections.'
              }
              actionLabel={tasks.length === 0 ? 'Create First Task' : undefined}
              onAction={tasks.length === 0 ? openCreateModal : undefined}
            />
          )}
        </AnimatePresence>
      </section>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : 'Add New Task'}
        subtitle="Stay focused on clear, actionable outcomes."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Task Title <span className="text-rose-400">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g. Finish design system documentation"
              className="glass-input"
              maxLength={120}
              autoFocus
            />
            {formError && <p className="mt-1 text-xs text-rose-400">{formError}</p>}
          </div>

          <div>
            <label htmlFor="task-desc" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes, links, or success criteria..."
              className="glass-input resize-none"
              maxLength={500}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-priority" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="glass-input"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-cat" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Category
              </label>
              <select
                id="task-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="glass-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-date" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#9299AD]">
                Due Date
              </label>
              <input
                id="task-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="glass-input"
              />
            </div>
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
              {editing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTask(deleteTarget.id);
            showToast('Task deleted', { variant: 'info' });
          }
        }}
        title="Delete task?"
        description={`Remove "${deleteTarget?.title ?? ''}" permanently from your local workspace?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
