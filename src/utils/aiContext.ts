import {
  AIContextSummary,
  FocusSession,
  JournalEntry,
  LearningEntry,
  MoodEntry,
  Task,
  UserProfile,
} from '../types/flowspace';
import { addDays, getTodayISO } from './date';

export function buildAIContextSummary(params: {
  profile: UserProfile | null;
  tasks: Task[];
  focusSessions: FocusSession[];
  moods: MoodEntry[];
  journal: JournalEntry[];
  learning: LearningEntry[];
}): AIContextSummary {
  const { profile, tasks, focusSessions, moods, journal, learning } = params;
  const today = getTodayISO();
  const weekStart = addDays(today, -6);
  const currentMonth = today.slice(0, 7);

  const completedTasks = tasks.filter((t) => t.completed);
  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedToday = completedTasks.filter((t) => t.completedAt?.slice(0, 10) === today).length;
  const completedThisWeek = completedTasks.filter((t) => {
    const day = t.completedAt?.slice(0, 10) ?? t.dueDate;
    return day >= weekStart && day <= today;
  }).length;
  const overdueCount = pendingTasks.filter((t) => t.dueDate && t.dueDate < today).length;

  const byCategory: Record<string, number> = {};
  tasks.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] ?? 0) + 1;
  });

  const completedSessions = focusSessions.filter((s) => s.completed && s.mode !== 'shortBreak' && s.mode !== 'longBreak');
  const totalMinutes = completedSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const todayMinutes = completedSessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const weekMinutes = completedSessions
    .filter((s) => s.date >= weekStart && s.date <= today)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const sortedMoods = [...moods].sort((a, b) => b.date.localeCompare(a.date));
  const todayMoodEntry = sortedMoods.find((m) => m.date === today) ?? null;
  const moodDistribution: Record<string, number> = {};
  moods.forEach((m) => {
    moodDistribution[m.mood] = (moodDistribution[m.mood] ?? 0) + 1;
  });

  const sortedJournal = [...journal].sort((a, b) => b.date.localeCompare(a.date));
  const learningByCategory: Record<string, number> = {};
  learning.forEach((l) => {
    learningByCategory[l.category] = (learningByCategory[l.category] ?? 0) + 1;
  });
  const sortedLearning = [...learning].sort((a, b) => b.date.localeCompare(a.date));

  return {
    userName: profile?.fullName || null,
    currentGoal: profile?.currentGoal || null,
    todayDate: today,
    tasks: {
      total: tasks.length,
      completed: completedTasks.length,
      pending: pendingTasks.length,
      completedToday,
      completedThisWeek,
      overdueCount,
      highPriorityPending: pendingTasks
        .filter((t) => t.priority === 'High')
        .slice(0, 5)
        .map((t) => t.title),
      byCategory,
    },
    focus: {
      totalSessions: focusSessions.length,
      completedSessions: completedSessions.length,
      totalMinutes,
      todayMinutes,
      weekMinutes,
      averageSessionMinutes:
        completedSessions.length > 0 ? Math.round(totalMinutes / completedSessions.length) : 0,
    },
    mood: {
      todayMood: todayMoodEntry?.mood ?? null,
      todayNote: todayMoodEntry?.note ?? null,
      recentMoods: sortedMoods.slice(0, 7).map((m) => ({
        date: m.date,
        mood: m.mood,
        note: m.note,
      })),
      distribution: moodDistribution,
    },
    journal: {
      totalEntries: journal.length,
      thisMonthEntries: journal.filter((j) => j.date.startsWith(currentMonth)).length,
      recentEntries: sortedJournal.slice(0, 4).map((j) => ({
        date: j.date,
        title: j.title,
        wentWell: j.prompts.wentWell,
        challenged: j.prompts.challenged,
        learned: j.prompts.learned,
        improveTomorrow: j.prompts.improveTomorrow,
        gratefulFor: j.prompts.gratefulFor,
        excerpt: j.content.slice(0, 180),
      })),
    },
    learning: {
      totalEntries: learning.length,
      thisWeekEntries: learning.filter((l) => l.date >= weekStart && l.date <= today).length,
      byCategory: learningByCategory,
      recentTopics: sortedLearning.slice(0, 6).map((l) => ({
        date: l.date,
        topic: l.topic,
        category: l.category,
        description: l.description.slice(0, 160),
      })),
    },
  };
}
