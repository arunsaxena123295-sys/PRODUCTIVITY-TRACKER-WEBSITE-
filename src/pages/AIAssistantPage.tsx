import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, Info, Loader2, Send, Sparkles, Trash2, User } from 'lucide-react';
import { AIMessage } from '../types/flowspace';
import { useFlow } from '../context/FlowContext';
import { buildAIContextSummary } from '../utils/aiContext';
import { generateId } from '../utils/date';
import { useToast } from '../components/ui/Toast';

const QUICK_PROMPTS = [
  'How productive was my week?',
  'What should I improve tomorrow?',
  'Summarize my learning this week.',
  'Analyze my recent mood and journal.',
  'Help me organize my top priorities.',
];

// Simple safe inline markdown formatter (bold + bullets) without raw HTML injection
function renderFormattedLine(line: string, key: number) {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <p key={key} className="leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={idx} className="font-semibold text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return (
            <em key={idx} className="italic text-white/90">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </p>
  );
}

// Local fallback matching api/ai.ts Demo Mode if backend is unreachable (e.g., static preview host)
function buildClientDemoFallback(
  message: string,
  context: ReturnType<typeof buildAIContextSummary>
): string {
  const lower = message.toLowerCase();
  const tasks = context.tasks;
  const focus = context.focus;
  if (lower.includes('week') || lower.includes('productive') || lower.includes('summary')) {
    const rate = tasks.total > 0 ? Math.round((tasks.completed / tasks.total) * 100) : 0;
    return [
      `Live summary from your saved FLOWSPACE workspace (${context.todayDate}):`,
      '',
      `- **Tasks:** ${tasks.completedThisWeek} completed this week · ${tasks.completed}/${tasks.total} total (${rate}%)`,
      `- **Focus:** ${focus.weekMinutes} min this week across ${focus.completedSessions} completed session(s)`,
      `- **Learning:** ${context.learning.thisWeekEntries} note(s) this week · **Journal:** ${context.journal.totalEntries} total entries`,
      context.mood.todayMood ? `- **Today's Mood:** **${context.mood.todayMood}**` : '- **Today\'s Mood:** Not logged yet',
    ].join('\n');
  }
  if (lower.includes('learn')) {
    if (context.learning.totalEntries === 0) {
      return `No learning entries are saved yet. Log one topic in **What I Learned** and ask again for a summary.`;
    }
    return [
      `You have **${context.learning.totalEntries}** learning entry(ies) (${context.learning.thisWeekEntries} this week).`,
      ...context.learning.recentTopics
        .slice(0, 4)
        .map((t) => `- **${t.topic}** (${t.category}) — ${t.description}`),
    ].join('\n');
  }
  return [
    `Workspace snapshot (${context.todayDate}):`,
    `- **Tasks:** ${tasks.completed} completed, ${tasks.pending} pending`,
    `- **Focus:** ${focus.totalMinutes} total minutes`,
    `- **Journal:** ${context.journal.totalEntries} entries · **Learning:** ${context.learning.totalEntries} entries`,
    '',
    `Next small step: ${
      tasks.highPriorityPending[0]
        ? `start a 25-min focus session on "${tasks.highPriorityPending[0]}".`
        : 'add 1–2 priorities for tomorrow and check in with your mood.'
    }`,
  ].join('\n');
}

export const AIAssistantPage: React.FC = () => {
  const {
    profile,
    tasks,
    focusSessions,
    moods,
    journal,
    learning,
    chatHistory,
    appendChatMessage,
    clearChatHistory,
  } = useFlow();
  const { showToast } = useToast();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [serverStatus, setServerStatus] = useState<{ configured: boolean; provider: string }>({
    configured: false,
    provider: 'demo',
  });
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const contextSummary = useMemo(
    () => buildAIContextSummary({ profile, tasks, focusSessions, moods, journal, learning }),
    [profile, tasks, focusSessions, moods, journal, learning]
  );

  // Check whether backend /api/ai has live API credentials configured
  useEffect(() => {
    let active = true;
    fetch('/api/ai')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === 'boolean') {
          setServerStatus({ configured: data.configured, provider: data.provider || 'demo' });
        }
      })
      .catch(() => {
        // Keep clearly labeled demo status
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: AIMessage = {
      id: generateId('msg'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
      mode: serverStatus.configured ? 'live' : 'demo',
    };
    appendChatMessage(userMsg);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: chatHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          context: contextSummary,
        }),
      });

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || `API returned ${res.status}`);
      }

      const data = (await res.json()) as {
        reply: string;
        mode: 'live' | 'demo';
        provider?: string;
      };

      appendChatMessage({
        id: generateId('msg'),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        mode: data.mode,
        provider: data.provider,
      });
    } catch {
      // Static hosting without /api/ai route falls back transparently to clearly labeled Demo Mode
      appendChatMessage({
        id: generateId('msg'),
        role: 'assistant',
        content: buildClientDemoFallback(trimmed, contextSummary),
        timestamp: new Date().toISOString(),
        mode: 'demo',
        provider: 'local-demo',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <section className="glass-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl gradient-btn">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-white">FLOW AI</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                  serverStatus.configured
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                }`}
              >
                {serverStatus.configured ? `Live AI (${serverStatus.provider})` : 'Demo Mode · Local Analysis'}
              </span>
            </div>
            <p className="text-xs text-[#9299AD]">
              {serverStatus.configured
                ? 'Connected securely through /api/ai with your environment API key.'
                : 'No live AI API key detected on the backend. Responses are deterministically computed from your real local data — not generated by an LLM.'}
            </p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearChatHistory();
              showToast('Conversation cleared', { variant: 'info' });
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-[#9299AD] hover:bg-white/10 hover:text-white self-start sm:self-center"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        )}
      </section>

      {/* Transparent API note */}
      {!serverStatus.configured && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.05] px-4 py-3 text-xs text-cyan-100/90">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
          <p>
            To enable live AI replies, set <code className="rounded bg-white/10 px-1">OPENAI_API_KEY</code> or{' '}
            <code className="rounded bg-white/10 px-1">GEMINI_API_KEY</code> in your server environment (never in frontend{' '}
            <code className="rounded bg-white/10 px-1">VITE_</code> variables). See <code className="rounded bg-white/10 px-1">.env.example</code>.
          </p>
        </div>
      )}

      {/* Chat Container */}
      <section className="glass-card-strong flex h-[calc(100dvh-18rem)] min-h-[380px] max-h-[760px] flex-col overflow-hidden border border-white/10">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-[var(--accent-primary)]/25 to-[var(--accent-tertiary)]/20 shadow-glow-sm">
                <Bot className="h-7 w-7 text-[var(--accent-tertiary)]" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Ask about your growth & momentum
              </h3>
              <p className="mt-2 max-w-md text-sm text-[#9299AD]">
                I can summarize your tasks, focus duration, journal reflections, mood trends, and learning entries stored right in your workspace.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-2xl">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white/90 transition hover:border-[var(--accent-primary)]/50 hover:bg-white/[0.09]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {chatHistory.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl gradient-btn">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[90%] sm:max-w-[78%] break-words rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm space-y-1.5 ${
                        isUser
                          ? 'bg-gradient-to-br from-[var(--accent-primary)]/30 to-[var(--accent-secondary)]/30 border border-[var(--accent-primary)]/30 text-white'
                          : 'bg-white/[0.05] border border-white/[0.09] text-white/90'
                      }`}
                    >
                      {!isUser && (
                        <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#9299AD]">
                          <span>FLOW AI</span>
                          <span className="h-1 w-1 rounded-full bg-white/30" />
                          <span className={msg.mode === 'live' ? 'text-emerald-300' : 'text-amber-300'}>
                            {msg.mode === 'live' ? `Live (${msg.provider})` : 'Demo Mode'}
                          </span>
                        </div>
                      )}
                      {msg.content.split('\n').map((line, i) =>
                        line.trim() === '' ? <div key={i} className="h-1" /> : renderFormattedLine(line, i)
                      )}
                    </div>
                    {isUser && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white">
                        {profile?.avatarDataUrl ? (
                          <img
                            src={profile.avatarDataUrl}
                            alt={profile.fullName}
                            className="h-full w-full rounded-xl object-cover"
                          />
                        ) : (
                          <User className="h-4 w-4" />
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl gradient-btn">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-xs text-[#9299AD]">
                    Analyzing your FLOWSPACE data...
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-white/[0.08] bg-[#080B16]/70 p-3 sm:p-4"
        >
          {chatHistory.length > 0 && (
            <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1">
              {QUICK_PROMPTS.slice(0, 3).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-[#9299AD] hover:bg-white/[0.08] hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask FLOW AI about your week, goals, mood, or learning..."
              className="glass-input flex-1"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="gradient-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-45 disabled:pointer-events-none"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
