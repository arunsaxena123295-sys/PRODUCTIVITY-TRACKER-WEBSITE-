export type ThemeId = 'nebula' | 'aurora' | 'solar' | 'midnight';

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskCategory = 'Personal' | 'Learning' | 'Work' | 'Projects' | 'Other';

export type MoodType = 'Happy' | 'Excited' | 'Calm' | 'Normal' | 'Tired' | 'Stressed';

export type LearningCategory =
  | 'Technology'
  | 'Communication'
  | 'Business'
  | 'Personal Development'
  | 'Creativity'
  | 'Other';

export type FocusModeType = 'pomodoro' | 'shortBreak' | 'longBreak' | 'custom';

export interface UserProfile {
  fullName: string;
  avatarDataUrl: string | null;
  bio: string;
  currentGoal: string;
  interests: string[];
  theme: ThemeId;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  mode: FocusModeType;
  label: string;
  durationMinutes: number;
  completed: boolean;
  date: string; // YYYY-MM-DD
  startedAt: string;
  endedAt: string;
}

export interface MoodEntry {
  id: string;
  mood: MoodType;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface JournalPrompts {
  wentWell: string;
  challenged: string;
  learned: string;
  improveTomorrow: string;
  gratefulFor: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  prompts: JournalPrompts;
  createdAt: string;
  updatedAt: string;
}

export interface LearningEntry {
  id: string;
  topic: string;
  category: LearningCategory;
  description: string;
  notes: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode: 'live' | 'demo';
  provider?: string;
}

export interface AppPreferences {
  theme: ThemeId;
  dailyTaskTarget: number;
  dailyFocusTargetMinutes: number;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  dailyReminderTime: string;
}

export interface FlowSpaceSnapshot {
  version: number;
  exportedAt: string;
  profile: UserProfile | null;
  tasks: Task[];
  focusSessions: FocusSession[];
  moods: MoodEntry[];
  journal: JournalEntry[];
  learning: LearningEntry[];
  chatHistory: AIMessage[];
  preferences: AppPreferences;
}

export interface AIContextSummary {
  userName: string | null;
  currentGoal: string | null;
  todayDate: string;
  tasks: {
    total: number;
    completed: number;
    pending: number;
    completedToday: number;
    completedThisWeek: number;
    overdueCount: number;
    highPriorityPending: string[];
    byCategory: Record<string, number>;
  };
  focus: {
    totalSessions: number;
    completedSessions: number;
    totalMinutes: number;
    todayMinutes: number;
    weekMinutes: number;
    averageSessionMinutes: number;
  };
  mood: {
    todayMood: MoodType | null;
    todayNote: string | null;
    recentMoods: Array<{ date: string; mood: MoodType; note: string }>;
    distribution: Record<string, number>;
  };
  journal: {
    totalEntries: number;
    thisMonthEntries: number;
    recentEntries: Array<{
      date: string;
      title: string;
      wentWell: string;
      challenged: string;
      learned: string;
      improveTomorrow: string;
      gratefulFor: string;
      excerpt: string;
    }>;
  };
  learning: {
    totalEntries: number;
    thisWeekEntries: number;
    byCategory: Record<string, number>;
    recentTopics: Array<{ date: string; topic: string; category: string; description: string }>;
  };
}
