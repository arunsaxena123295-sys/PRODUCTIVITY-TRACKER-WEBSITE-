import {
  AIMessage,
  AppPreferences,
  FlowSpaceSnapshot,
  FocusSession,
  JournalEntry,
  LearningEntry,
  MoodEntry,
  Task,
  UserProfile,
} from '../types/flowspace';

const STORAGE_KEYS = {
  profile: 'flowspace.profile.v1',
  tasks: 'flowspace.tasks.v1',
  focusSessions: 'flowspace.focus.v1',
  moods: 'flowspace.moods.v1',
  journal: 'flowspace.journal.v1',
  learning: 'flowspace.learning.v1',
  chatHistory: 'flowspace.chat.v1',
  preferences: 'flowspace.preferences.v1',
} as const;

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'nebula',
  dailyTaskTarget: 5,
  dailyFocusTargetMinutes: 90,
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  notificationsEnabled: true,
  soundEnabled: true,
  dailyReminderTime: '09:00',
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[FLOWSPACE storage] Failed to persist ${key}`, err);
  }
}

/**
 * Repository interface designed so a future Supabase adapter (without auth)
 * can be swapped in cleanly without refactoring feature components.
 */
export interface FlowRepository {
  loadAll(): {
    profile: UserProfile | null;
    tasks: Task[];
    focusSessions: FocusSession[];
    moods: MoodEntry[];
    journal: JournalEntry[];
    learning: LearningEntry[];
    chatHistory: AIMessage[];
    preferences: AppPreferences;
  };
  saveProfile(profile: UserProfile | null): void;
  saveTasks(tasks: Task[]): void;
  saveFocusSessions(sessions: FocusSession[]): void;
  saveMoods(moods: MoodEntry[]): void;
  saveJournal(entries: JournalEntry[]): void;
  saveLearning(entries: LearningEntry[]): void;
  saveChatHistory(messages: AIMessage[]): void;
  savePreferences(preferences: AppPreferences): void;
  exportSnapshot(): FlowSpaceSnapshot;
  clearAll(): void;
}

export const localFlowRepository: FlowRepository = {
  loadAll() {
    return {
      profile: readJSON<UserProfile | null>(STORAGE_KEYS.profile, null),
      tasks: readJSON<Task[]>(STORAGE_KEYS.tasks, []),
      focusSessions: readJSON<FocusSession[]>(STORAGE_KEYS.focusSessions, []),
      moods: readJSON<MoodEntry[]>(STORAGE_KEYS.moods, []),
      journal: readJSON<JournalEntry[]>(STORAGE_KEYS.journal, []),
      learning: readJSON<LearningEntry[]>(STORAGE_KEYS.learning, []),
      chatHistory: readJSON<AIMessage[]>(STORAGE_KEYS.chatHistory, []),
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...readJSON<Partial<AppPreferences>>(STORAGE_KEYS.preferences, {}),
      },
    };
  },
  saveProfile(profile) {
    if (profile === null) {
      window.localStorage.removeItem(STORAGE_KEYS.profile);
    } else {
      writeJSON(STORAGE_KEYS.profile, profile);
    }
  },
  saveTasks(tasks) {
    writeJSON(STORAGE_KEYS.tasks, tasks);
  },
  saveFocusSessions(sessions) {
    writeJSON(STORAGE_KEYS.focusSessions, sessions);
  },
  saveMoods(moods) {
    writeJSON(STORAGE_KEYS.moods, moods);
  },
  saveJournal(entries) {
    writeJSON(STORAGE_KEYS.journal, entries);
  },
  saveLearning(entries) {
    writeJSON(STORAGE_KEYS.learning, entries);
  },
  saveChatHistory(messages) {
    writeJSON(STORAGE_KEYS.chatHistory, messages.slice(-60));
  },
  savePreferences(preferences) {
    writeJSON(STORAGE_KEYS.preferences, preferences);
  },
  exportSnapshot() {
    const all = this.loadAll();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...all,
    };
  },
  clearAll() {
    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
  },
};

export function compressImageFile(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export { STORAGE_KEYS };
