import type { AIContextSummary } from '../src/types/flowspace';

interface FlowAiRequestBody {
  message?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  context?: AIContextSummary;
}

export interface FlowAiResponse {
  reply: string;
  mode: 'live' | 'demo';
  provider: 'openai' | 'gemini' | 'demo' | 'disabled';
}

export interface FlowAiServerConfig {
  enabled?: boolean;
  provider?: 'auto' | 'openai' | 'gemini' | 'demo';
  openaiModel?: string;
  geminiModel?: string;
  systemInstructions?: string;
}

const SYSTEM_PROMPT = `You are FLOW AI, a calm, insightful, encouraging personal growth and productivity assistant inside FLOWSPACE.
You receive a JSON summary of the user's ACTUAL saved tasks, focus sessions, moods, journal reflections, and learning entries.
Rules:
- Base every statistic and observation strictly on the provided data. Never invent entries or metrics.
- When data is empty or sparse, acknowledge it warmly and recommend one tiny, practical next step.
- Keep responses concise, structured with clean bullet points, and actionable.
- Never mention authentication, accounts, or logins.`;

function buildDeterministicDemoReply(prompt: string, context?: AIContextSummary): string {
  const lower = prompt.toLowerCase();
  const name = context?.userName ? `${context.userName}, ` : '';
  const tasks = context?.tasks;
  const focus = context?.focus;
  const mood = context?.mood;
  const journal = context?.journal;
  const learning = context?.learning;

  if (!context) {
    return `${name}I'm running in clearly labeled **Demo Mode** (no live AI API key is configured on the server). Add a few tasks, focus sessions, or journal entries and ask again for a personalized breakdown based on your real data.`;
  }

  // Weekly productivity summary
  if (lower.includes('week') || lower.includes('productive') || lower.includes('summary')) {
    const completionRate =
      tasks && tasks.total > 0 ? Math.round((tasks.completed / tasks.total) * 100) : 0;
    const focusHours = focus ? (focus.weekMinutes / 60).toFixed(1) : '0.0';
    const topCategories = tasks
      ? Object.entries(tasks.byCategory)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
          .map(([k, v]) => `${k} (${v})`)
          .join(', ')
      : '';

    const insights: string[] = [
      `Here is a live summary from your saved FLOWSPACE data (${context.todayDate}):`,
      '',
      `- **Tasks:** ${tasks?.completedThisWeek ?? 0} completed this week · ${tasks?.completed ?? 0}/${tasks?.total ?? 0} overall (${completionRate}% completion rate)${topCategories ? ` · Top areas: ${topCategories}` : ''}.`,
      `- **Focus Time:** ${focus?.weekMinutes ?? 0} min (${focusHours}h) logged this week across ${focus?.completedSessions ?? 0} completed session(s).`,
      `- **Learning:** ${learning?.thisWeekEntries ?? 0} learning note(s) captured this week.`,
      `- **Reflection:** ${journal?.thisMonthEntries ?? 0} journal entry(ies) this month${mood?.todayMood ? ` · Today's mood: **${mood.todayMood}**` : ''}.`,
    ];

    if ((tasks?.total ?? 0) === 0 && (focus?.totalSessions ?? 0) === 0) {
      insights.push(
        '',
        `Since your workspace is fresh, start small today: add **2–3 realistic tasks** in the To-Do List and run one **25-minute Pomodoro** in Focus Mode.`
      );
    } else if ((tasks?.overdueCount ?? 0) > 0) {
      insights.push(
        '',
        `Heads up: you have **${tasks?.overdueCount}** overdue task(s). Consider finishing the smallest one first or rescheduling to clear mental friction.`
      );
    } else {
      insights.push(
        '',
        `Momentum looks clean. Protect one uninterrupted focus block tomorrow to push ${context.currentGoal ? `your goal ("${context.currentGoal}")` : 'your top priority'} forward.`
      );
    }
    return insights.join('\n');
  }

  // Learning summary
  if (lower.includes('learn') || lower.includes('study') || lower.includes('topic')) {
    if (!learning || learning.totalEntries === 0) {
      return `You haven't logged any entries in **What I Learned** yet. Capture even one takeaway today—a concept, article insight, or lesson from work—and I'll summarize your growth patterns here.`;
    }
    const recent = learning.recentTopics
      .slice(0, 4)
      .map((item) => `- **${item.topic}** (${item.category}, ${item.date}) — ${item.description}`)
      .join('\n');
    const categories = Object.entries(learning.byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([c, n]) => `${c} (${n})`)
      .join(', ');
    return [
      `You've logged **${learning.totalEntries}** learning entry(ies) total (${learning.thisWeekEntries} this week).`,
      `Category breakdown: ${categories}.`,
      '',
      'Recent highlights:',
      recent,
      '',
      `Suggestion: revisit your most recent note and write down one small way to apply it in the next 48 hours.`,
    ].join('\n');
  }

  // Journal / mood reflection
  if (lower.includes('journal') || lower.includes('mood') || lower.includes('reflect') || lower.includes('feel')) {
    const moodEntries = mood?.recentMoods ?? [];
    const journalEntries = journal?.recentEntries ?? [];
    if (moodEntries.length === 0 && journalEntries.length === 0) {
      return `No mood check-ins or journal entries are saved yet. Logging a quick mood and answering one reflection prompt takes under 60 seconds and helps spot energy patterns over time.`;
    }
    const latestJournal = journalEntries[0];
    const parts: string[] = ['Here is what your recent check-ins show:'];
    if (moodEntries.length > 0) {
      const topMood = Object.entries(mood?.distribution ?? {}).sort((a, b) => b[1] - a[1])[0];
      parts.push(
        `- **Mood Pattern:** ${mood?.todayMood ? `Today you logged **${mood.todayMood}**. ` : ''}${topMood ? `Most frequent mood: **${topMood[0]}** (${topMood[1]}x).` : ''}`
      );
    }
    if (latestJournal) {
      parts.push(`- **Latest Journal (${latestJournal.date}):** "${latestJournal.title}"`);
      if (latestJournal.wentWell) parts.push(`  - Went well: ${latestJournal.wentWell}`);
      if (latestJournal.challenged) parts.push(`  - Challenged by: ${latestJournal.challenged}`);
      if (latestJournal.improveTomorrow)
        parts.push(`  - Planned improvement: ${latestJournal.improveTomorrow}`);
    }
    return parts.join('\n');
  }

  // Improve tomorrow / task organization / goals
  if (
    lower.includes('improve') ||
    lower.includes('tomorrow') ||
    lower.includes('task') ||
    lower.includes('priorit') ||
    lower.includes('goal') ||
    lower.includes('plan')
  ) {
    const suggestions: string[] = [];
    if (tasks && tasks.highPriorityPending.length > 0) {
      suggestions.push(
        `1. **Tackle High-Priority First:** Start your next focus session on: ${tasks.highPriorityPending
          .slice(0, 3)
          .map((t) => `"${t}"`)
          .join(', ')}.`
      );
    } else if (tasks && tasks.pending > 0) {
      suggestions.push(
        `1. **Pick One Anchor Task:** You have ${tasks.pending} pending task(s). Choose the single task that would make tomorrow feel like a win.`
      );
    } else {
      suggestions.push(
        `1. **Set Tomorrow's Top 3:** Write down 1 high-priority and 2 quick-win tasks before ending today.`
      );
    }

    if ((focus?.todayMinutes ?? 0) < 25) {
      suggestions.push(
        `2. **Protect One Focus Block:** You logged ${focus?.todayMinutes ?? 0} min of focus today. Schedule one distraction-free 25-minute Pomodoro tomorrow morning.`
      );
    } else {
      suggestions.push(
        `2. **Keep Focus Rhythm:** You already logged ${focus?.todayMinutes} min today—pair deep work blocks with intentional short breaks.`
      );
    }

    const latestImprovement = journal?.recentEntries.find((e) => e.improveTomorrow)?.improveTomorrow;
    if (latestImprovement) {
      suggestions.push(`3. **Honor Your Own Reflection:** From your journal — "${latestImprovement}".`);
    } else if (context.currentGoal) {
      suggestions.push(
        `3. **Align With Your Goal:** Take one 15-minute step directly tied to "${context.currentGoal}".`
      );
    } else {
      suggestions.push(
        `3. **Close the Loop With Reflection:** Spend 2 minutes in Daily Journal tomorrow evening noting what went well and what you learned.`
      );
    }

    return [`Actionable plan for ${name}based on your actual FLOWSPACE data:`, '', ...suggestions].join(
      '\n'
    );
  }

  // General overview fallback
  return [
    `I analyzed your local FLOWSPACE workspace (${context.todayDate}):`,
    `- **Tasks:** ${tasks?.completed ?? 0} completed · ${tasks?.pending ?? 0} pending`,
    `- **Focus:** ${focus?.totalMinutes ?? 0} min across ${focus?.completedSessions ?? 0} completed session(s)`,
    `- **Mood:** ${mood?.todayMood ?? 'Not logged today'} · **Journal:** ${journal?.totalEntries ?? 0} entries · **Learning:** ${learning?.totalEntries ?? 0} entries`,
    '',
    `Try asking: *"How productive was my week?"*, *"What should I improve tomorrow?"*, *"Summarize my learning this week"*, or *"Analyze my recent mood and journal."*`,
  ].join('\n');
}

export async function handleFlowAiRequest(
  body: FlowAiRequestBody,
  serverConfig?: FlowAiServerConfig
): Promise<FlowAiResponse> {
  if (serverConfig && serverConfig.enabled === false) {
    return {
      reply: 'FLOW AI is currently paused by the workspace administrator. All of your other FLOWSPACE tools continue to work normally.',
      mode: 'demo',
      provider: 'disabled',
    };
  }

  const message = (body.message ?? '').trim();
  const context = body.context;
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const activeSystemPrompt = serverConfig?.systemInstructions?.trim() || SYSTEM_PROMPT;
  const preferredProvider = serverConfig?.provider || 'auto';

  if (!message) {
    return {
      reply: 'Please enter a message so I can analyze your FLOWSPACE progress.',
      mode: 'demo',
      provider: 'demo',
    };
  }

  const openAiKey = preferredProvider === 'demo' || preferredProvider === 'gemini' ? undefined : process.env.OPENAI_API_KEY;
  const geminiKey = preferredProvider === 'demo' || preferredProvider === 'openai' ? undefined : process.env.GEMINI_API_KEY;

  // 1. Live OpenAI integration (if configured on server)
  if (openAiKey) {
    const model = serverConfig?.openaiModel || process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        messages: [
          { role: 'system', content: `${activeSystemPrompt}\n\nUSER_DATA:\n${JSON.stringify(context ?? {})}` },
          ...history.map((h) => ({ role: h.role, content: h.content })),
          { role: 'user', content: message },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorText.slice(0, 200)}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    return {
      reply: reply || 'No response returned from the model.',
      mode: 'live',
      provider: 'openai',
    };
  }

  // 2. Live Google Gemini integration (if configured on server)
  if (geminiKey) {
    const model = serverConfig?.geminiModel || process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

    const contents = [
      ...history.map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: `${activeSystemPrompt}\n\nUSER_DATA:\n${JSON.stringify(context ?? {})}` }],
        },
        contents,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorText.slice(0, 200)}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return {
      reply: reply || 'No response returned from Gemini.',
      mode: 'live',
      provider: 'gemini',
    };
  }

  // 3. Clearly labeled local Demo Mode (strictly uses real user data from context)
  return {
    reply: buildDeterministicDemoReply(message, context),
    mode: 'demo',
    provider: 'demo',
  };
}

// Vercel/Serverless HTTP handler export
export default async function handler(req: {
  method?: string;
  body?: FlowAiRequestBody | string;
}, res: {
  status: (code: number) => { json: (data: unknown) => void };
  setHeader: (name: string, value: string) => void;
}) {
  if (req.method === 'GET') {
    const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    return res.status(200).json({
      configured: hasOpenAI || hasGemini,
      provider: hasOpenAI ? 'openai' : hasGemini ? 'gemini' : 'demo',
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body =
      typeof req.body === 'string' ? (JSON.parse(req.body) as FlowAiRequestBody) : req.body ?? {};
    const result = await handleFlowAiRequest(body);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to process AI request',
    });
  }
}
