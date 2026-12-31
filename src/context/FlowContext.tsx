import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AIMessage,
  AppPreferences,
  FlowSpaceSnapshot,
  FocusSession,
  JournalEntry,
  LearningEntry,
  MoodEntry,
  MoodType,
  Task,
  ThemeId,
  UserProfile,
} from '../types/flowspace';
import { DEFAULT_PREFERENCES, STORAGE_KEYS, localFlowRepository } from '../data/storage';
import { buildOptionalSampleData } from '../data/sampleData';
import { generateId, getTodayISO } from '../utils/date';

interface FlowContextValue {
  profile: UserProfile | null;
  tasks: Task[];
  focusSessions: FocusSession[];
  moods: MoodEntry[];
  journal: JournalEntry[];
  learning: LearningEntry[];
  chatHistory: AIMessage[];
  preferences: AppPreferences;
  activeTheme: ThemeId;

  // Profile modal control (triggered from navbar or anywhere)
  profileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;

  // Profile CRUD
  saveProfile: (input: Omit<UserProfile, 'createdAt' | 'updatedAt'>) => void;
  deleteProfile: () => void;

  // Tasks CRUD
  addTask: (input: Omit<Task, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'updatedAt'>) => Task;
  updateTask: (id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;

  // Focus sessions
  addFocusSession: (input: Omit<FocusSession, 'id'>) => FocusSession;
  deleteFocusSession: (id: string) => void;

  // Mood tracker
  saveMood: (mood: MoodType, note: string, date?: string) => MoodEntry;
  deleteMood: (id: string) => void;

  // Journal
  addJournalEntry: (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => JournalEntry;
  updateJournalEntry: (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => void;
  deleteJournalEntry: (id: string) => void;

  // Learning
  addLearningEntry: (input: Omit<LearningEntry, 'id' | 'createdAt' | 'updatedAt'>) => LearningEntry;
  updateLearningEntry: (id: string, patch: Partial<Omit<LearningEntry, 'id' | 'createdAt'>>) => void;
  deleteLearningEntry: (id: string) => void;

  // AI chat history
  appendChatMessage: (message: AIMessage) => void;
  clearChatHistory: () => void;

  // Preferences & Data management
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  exportData: () => FlowSpaceSnapshot;
  importData: (snapshot: Partial<FlowSpaceSnapshot>) => void;
  loadOptionalSampleWorkspace: () => void;
  clearAllData: () => void;
}

const FlowContext = createContext<FlowContextValue | null>(null);

export const FlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => localFlowRepository.loadAll(), []);

  const [profile, setProfile] = useState<UserProfile | null>(initial.profile);
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>(initial.focusSessions);
  const [moods, setMoods] = useState<MoodEntry[]>(initial.moods);
  const [journal, setJournal] = useState<JournalEntry[]>(initial.journal);
  const [learning, setLearning] = useState<LearningEntry[]>(initial.learning);
  const [chatHistory, setChatHistory] = useState<AIMessage[]>(initial.chatHistory);
  const [preferences, setPreferences] = useState<AppPreferences>(initial.preferences);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const activeTheme: ThemeId = preferences.theme || profile?.theme || 'nebula';

  // Apply theme CSS variables globally
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  // Persist slices whenever they change
  useEffect(() => localFlowRepository.saveProfile(profile), [profile]);
  useEffect(() => localFlowRepository.saveTasks(tasks), [tasks]);
  useEffect(() => localFlowRepository.saveFocusSessions(focusSessions), [focusSessions]);
  useEffect(() => localFlowRepository.saveMoods(moods), [moods]);
  useEffect(() => localFlowRepository.saveJournal(journal), [journal]);
  useEffect(() => localFlowRepository.saveLearning(learning), [learning]);
  useEffect(() => localFlowRepository.saveChatHistory(chatHistory), [chatHistory]);
  useEffect(() => localFlowRepository.savePreferences(preferences), [preferences]);

  // Keep open tabs synchronized
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || !Object.values(STORAGE_KEYS).includes(e.key as (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS])) {
        return;
      }
      const next = localFlowRepository.loadAll();
      setProfile(next.profile);
      setTasks(next.tasks);
      setFocusSessions(next.focusSessions);
      setMoods(next.moods);
      setJournal(next.journal);
      setLearning(next.learning);
      setChatHistory(next.chatHistory);
      setPreferences(next.preferences);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const openProfileModal = useCallback(() => setProfileModalOpen(true), []);
  const closeProfileModal = useCallback(() => setProfileModalOpen(false), []);

  const saveProfile = useCallback(
    (input: Omit<UserProfile, 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      setProfile((prev) => ({
        ...input,
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
      }));
      if (input.theme) {
        setPreferences((prev) => ({ ...prev, theme: input.theme }));
      }
    },
    []
  );

  const deleteProfile = useCallback(() => {
    setProfile(null);
  }, []);

  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: Task = {
        id: generateId('task'),
        ...input,
        completed: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateTask = useCallback((id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: now } : t)));
  }, []);

  const toggleTask = useCallback((id: string) => {
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? now : null,
              updatedAt: now,
            }
          : t
      )
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addFocusSession = useCallback((input: Omit<FocusSession, 'id'>) => {
    const created: FocusSession = { id: generateId('focus'), ...input };
    setFocusSessions((prev) => [created, ...prev]);
    return created;
  }, []);

  const deleteFocusSession = useCallback((id: string) => {
    setFocusSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const saveMood = useCallback((mood: MoodType, note: string, date = getTodayISO()) => {
    const now = new Date().toISOString();
    let result: MoodEntry = { id: generateId('mood'), mood, note: note.trim(), date, createdAt: now };
    setMoods((prev) => {
      const existing = prev.find((m) => m.date === date);
      if (existing) {
        result = { ...existing, mood, note: note.trim(), createdAt: now };
        return prev.map((m) => (m.date === date ? result : m));
      }
      return [result, ...prev];
    });
    return result;
  }, []);

  const deleteMood = useCallback((id: string) => {
    setMoods((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const addJournalEntry = useCallback(
    (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: JournalEntry = {
        id: generateId('journal'),
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      setJournal((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateJournalEntry = useCallback(
    (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setJournal((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e)));
    },
    []
  );

  const deleteJournalEntry = useCallback((id: string) => {
    setJournal((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const addLearningEntry = useCallback(
    (input: Omit<LearningEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: LearningEntry = {
        id: generateId('learn'),
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      setLearning((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateLearningEntry = useCallback(
    (id: string, patch: Partial<Omit<LearningEntry, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      setLearning((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e)));
    },
    []
  );

  const deleteLearningEntry = useCallback((id: string) => {
    setLearning((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const appendChatMessage = useCallback((message: AIMessage) => {
    setChatHistory((prev) => [...prev, message]);
  }, []);

  const clearChatHistory = useCallback(() => {
    setChatHistory([]);
  }, []);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
    if (patch.theme) {
      setProfile((prev) => (prev ? { ...prev, theme: patch.theme!, updatedAt: new Date().toISOString() } : prev));
    }
  }, []);

  const exportData = useCallback((): FlowSpaceSnapshot => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      tasks,
      focusSessions,
      moods,
      journal,
      learning,
      chatHistory,
      preferences,
    };
  }, [profile, tasks, focusSessions, moods, journal, learning, chatHistory, preferences]);

  const importData = useCallback((snapshot: Partial<FlowSpaceSnapshot>) => {
    if (snapshot.profile !== undefined) setProfile(snapshot.profile);
    if (Array.isArray(snapshot.tasks)) setTasks(snapshot.tasks);
    if (Array.isArray(snapshot.focusSessions)) setFocusSessions(snapshot.focusSessions);
    if (Array.isArray(snapshot.moods)) setMoods(snapshot.moods);
    if (Array.isArray(snapshot.journal)) setJournal(snapshot.journal);
    if (Array.isArray(snapshot.learning)) setLearning(snapshot.learning);
    if (Array.isArray(snapshot.chatHistory)) setChatHistory(snapshot.chatHistory);
    if (snapshot.preferences) {
      setPreferences({ ...DEFAULT_PREFERENCES, ...snapshot.preferences });
    }
  }, []);

  const loadOptionalSampleWorkspace = useCallback(() => {
    const sample = buildOptionalSampleData();
    setTasks(sample.tasks);
    setFocusSessions(sample.focusSessions);
    setMoods(sample.moods);
    setJournal(sample.journal);
    setLearning(sample.learning);
  }, []);

  const clearAllData = useCallback(() => {
    localFlowRepository.clearAll();
    setProfile(null);
    setTasks([]);
    setFocusSessions([]);
    setMoods([]);
    setJournal([]);
    setLearning([]);
    setChatHistory([]);
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const value: FlowContextValue = {
    profile,
    tasks,
    focusSessions,
    moods,
    journal,
    learning,
    chatHistory,
    preferences,
    activeTheme,
    profileModalOpen,
    openProfileModal,
    closeProfileModal,
    saveProfile,
    deleteProfile,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    addFocusSession,
    deleteFocusSession,
    saveMood,
    deleteMood,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addLearningEntry,
    updateLearningEntry,
    deleteLearningEntry,
    appendChatMessage,
    clearChatHistory,
    updatePreferences,
    exportData,
    importData,
    loadOptionalSampleWorkspace,
    clearAllData,
  };

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
};

export function useFlow(): FlowContextValue {
  const ctx = useContext(FlowContext);
  if (!ctx) throw new Error('useFlow must be used within FlowProvider');
  return ctx;
}
