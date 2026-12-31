import {
  FocusSession,
  JournalEntry,
  LearningEntry,
  MoodEntry,
  Task,
} from '../types/flowspace';
import { addDays, getTodayISO } from '../utils/date';

/**
 * Optional sample data generator ONLY invoked when the user explicitly clicks
 * "Load Sample Workspace" in Settings. Default initial app state is always empty
 * so analytics never fabricate user statistics.
 */
export function buildOptionalSampleData(): {
  tasks: Task[];
  focusSessions: FocusSession[];
  moods: MoodEntry[];
  journal: JournalEntry[];
  learning: LearningEntry[];
} {
  const today = getTodayISO();
  const now = new Date().toISOString();

  const tasks: Task[] = [
    {
      id: 'sample-task-1',
      title: 'Outline Q1 personal growth roadmap',
      description: 'Define 3 high-impact skills and weekly milestones.',
      priority: 'High',
      category: 'Personal',
      dueDate: today,
      completed: true,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-task-2',
      title: 'Deep work sprint on portfolio architecture',
      description: 'Refactor navigation transitions and polish responsive cards.',
      priority: 'High',
      category: 'Projects',
      dueDate: today,
      completed: true,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-task-3',
      title: 'Read chapter 4 of Designing Data-Intensive Apps',
      description: 'Take structured notes on encoding and schema evolution.',
      priority: 'Medium',
      category: 'Learning',
      dueDate: today,
      completed: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-task-4',
      title: 'Plan tomorrow top 3 priorities',
      description: 'Keep the morning block free for uninterrupted deep work.',
      priority: 'Low',
      category: 'Personal',
      dueDate: addDays(today, 1),
      completed: false,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-task-5',
      title: 'Review weekly spending & savings goal',
      description: 'Check automated transfers and update tracker.',
      priority: 'Medium',
      category: 'Other',
      dueDate: addDays(today, -1),
      completed: true,
      completedAt: addDays(today, -1) + 'T18:00:00.000Z',
      createdAt: addDays(today, -2) + 'T09:00:00.000Z',
      updatedAt: addDays(today, -1) + 'T18:00:00.000Z',
    },
    {
      id: 'sample-task-6',
      title: 'Draft async project status update',
      description: 'Summarize blockers, completed deliverables, and next sprint scope.',
      priority: 'Medium',
      category: 'Work',
      dueDate: addDays(today, -2),
      completed: true,
      completedAt: addDays(today, -2) + 'T16:30:00.000Z',
      createdAt: addDays(today, -3) + 'T10:00:00.000Z',
      updatedAt: addDays(today, -2) + 'T16:30:00.000Z',
    },
  ];

  const focusSessions: FocusSession[] = [
    {
      id: 'sample-focus-1',
      mode: 'pomodoro',
      label: 'Morning Deep Work',
      durationMinutes: 25,
      completed: true,
      date: today,
      startedAt: today + 'T09:00:00.000Z',
      endedAt: today + 'T09:25:00.000Z',
    },
    {
      id: 'sample-focus-2',
      mode: 'custom',
      label: 'Architecture Sprint',
      durationMinutes: 45,
      completed: true,
      date: addDays(today, -1),
      startedAt: addDays(today, -1) + 'T10:00:00.000Z',
      endedAt: addDays(today, -1) + 'T10:45:00.000Z',
    },
    {
      id: 'sample-focus-3',
      mode: 'pomodoro',
      label: 'Technical Reading',
      durationMinutes: 25,
      completed: true,
      date: addDays(today, -2),
      startedAt: addDays(today, -2) + 'T14:00:00.000Z',
      endedAt: addDays(today, -2) + 'T14:25:00.000Z',
    },
    {
      id: 'sample-focus-4',
      mode: 'pomodoro',
      label: 'Weekly Review',
      durationMinutes: 30,
      completed: true,
      date: addDays(today, -3),
      startedAt: addDays(today, -3) + 'T11:00:00.000Z',
      endedAt: addDays(today, -3) + 'T11:30:00.000Z',
    },
  ];

  const moods: MoodEntry[] = [
    {
      id: 'sample-mood-1',
      mood: 'Excited',
      note: 'Momentum is strong after finishing two priority milestones.',
      date: today,
      createdAt: now,
    },
    {
      id: 'sample-mood-2',
      mood: 'Calm',
      note: 'Steady energy throughout the afternoon.',
      date: addDays(today, -1),
      createdAt: addDays(today, -1) + 'T19:00:00.000Z',
    },
    {
      id: 'sample-mood-3',
      mood: 'Happy',
      note: 'Productive learning session and a good evening walk.',
      date: addDays(today, -2),
      createdAt: addDays(today, -2) + 'T20:00:00.000Z',
    },
    {
      id: 'sample-mood-4',
      mood: 'Tired',
      note: 'Late night — need to protect sleep window tonight.',
      date: addDays(today, -3),
      createdAt: addDays(today, -3) + 'T21:00:00.000Z',
    },
  ];

  const journal: JournalEntry[] = [
    {
      id: 'sample-journal-1',
      title: 'Finding rhythm with morning deep work',
      content:
        'Blocking the first 90 minutes without notifications made a noticeable difference in clarity and output today.',
      date: today,
      prompts: {
        wentWell: 'Completed my highest-leverage tasks before noon.',
        challenged: 'Avoided context switching when new ideas popped up.',
        learned: 'Writing distracting ideas onto a quick parking list keeps focus intact.',
        improveTomorrow: 'Start the first focus timer 15 minutes earlier.',
        gratefulFor: 'Quiet mornings and steady progress.',
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-journal-2',
      title: 'Clarity comes from simplification',
      content:
        'Cut three low-value tasks from my backlog so I could commit fully to the project that matters most right now.',
      date: addDays(today, -2),
      prompts: {
        wentWell: 'Cleared mental clutter and tightened scope.',
        challenged: 'Saying no to interesting but non-essential side ideas.',
        learned: 'Constraint sharpens creativity.',
        improveTomorrow: 'Review energy levels before scheduling afternoon blocks.',
        gratefulFor: 'Good conversations with friends.',
      },
      createdAt: addDays(today, -2) + 'T20:30:00.000Z',
      updatedAt: addDays(today, -2) + 'T20:30:00.000Z',
    },
  ];

  const learning: LearningEntry[] = [
    {
      id: 'sample-learn-1',
      topic: 'Motion choreography with GSAP ScrollTrigger',
      category: 'Technology',
      description: 'Explored pinned storytelling sections, scrubbed transforms, and reduced-motion fallbacks.',
      notes: 'Always wrap ScrollTrigger animations inside gsap.context() for clean React unmount cleanup.',
      date: today,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-learn-2',
      topic: 'Structured async communication',
      category: 'Communication',
      description: 'Learned the Context → Decision → Next Steps format for clearer written updates.',
      notes: 'Lead with the takeaway so readers immediately grasp what needs attention.',
      date: addDays(today, -1),
      createdAt: addDays(today, -1) + 'T17:00:00.000Z',
      updatedAt: addDays(today, -1) + 'T17:00:00.000Z',
    },
    {
      id: 'sample-learn-3',
      topic: 'Habit stacking & environment design',
      category: 'Personal Development',
      description: 'Pair a new desired habit with an existing anchor cue to reduce friction.',
      notes: 'Opening the journal right after evening tea makes daily reflection effortless.',
      date: addDays(today, -3),
      createdAt: addDays(today, -3) + 'T18:00:00.000Z',
      updatedAt: addDays(today, -3) + 'T18:00:00.000Z',
    },
  ];

  return { tasks, focusSessions, moods, journal, learning };
}
