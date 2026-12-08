"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toLocalDateString } from "@/lib/dates";
import {
  clearAllStoredData,
  createDefaultAppData,
  createDefaultTimerState,
  DEFAULT_PREFERENCES,
  loadAppData,
  loadTimerState,
  sanitizeAppData,
  saveAppData,
  saveTimerState,
} from "@/lib/storage";
import {
  AppData,
  FocusSession,
  Goal,
  Habit,
  HabitLog,
  JournalEntry,
  Milestone,
  Priority,
  Task,
  TimerMode,
  TimerState,
  UserPreferences,
} from "@/types";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getModeDurationSeconds(
  mode: TimerMode,
  prefs: UserPreferences
): number {
  switch (mode) {
    case "shortBreak":
      return prefs.shortBreakMinutes * 60;
    case "longBreak":
      return prefs.longBreakMinutes * 60;
    case "focus":
    default:
      return prefs.focusDurationMinutes * 60;
  }
}

export interface TaskInput {
  title: string;
  description?: string;
  priority: Priority;
  dueDate?: string;
  estimatedMinutes?: number;
  category?: string;
  goalId?: string;
}

export interface GoalInput {
  title: string;
  description?: string;
  targetDate?: string;
  milestones?: { title: string; completed?: boolean }[];
}

export interface HabitInput {
  title: string;
  description?: string;
  category?: string;
}

export interface JournalInput {
  date: string;
  title: string;
  content: string;
  goalId?: string;
  tags: string[];
  reflection?: {
    accomplished: string;
    struggled: string;
    learned: string;
    improveTomorrow: string;
  };
}

interface AppContextValue {
  data: AppData;
  timer: TimerState;
  isHydrated: boolean;
  storageError: string | null;
  dismissStorageError: () => void;

  // Task actions
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, updates: Partial<Omit<Task, "id" | "createdAt">>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;

  // Goal & Milestone actions
  addGoal: (input: GoalInput) => Goal;
  updateGoal: (
    id: string,
    updates: Partial<Omit<Goal, "id" | "createdAt" | "milestones">>
  ) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  deleteMilestone: (goalId: string, milestoneId: string) => void;

  // Habit actions
  addHabit: (input: HabitInput) => void;
  updateHabit: (id: string, updates: Partial<Omit<Habit, "id" | "createdAt">>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitCompletion: (habitId: string, date?: string) => void;

  // Journal actions
  addJournalEntry: (input: JournalInput) => void;
  updateJournalEntry: (
    id: string,
    updates: Partial<Omit<JournalEntry, "id" | "createdAt">>
  ) => void;
  deleteJournalEntry: (id: string) => void;

  // Timer actions
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  setTimerMode: (mode: TimerMode) => void;
  setTimerContext: (taskId?: string, goalId?: string) => void;
  logManualFocusSession: (
    durationMinutes: number,
    options?: { taskId?: string; goalId?: string; date?: string }
  ) => void;

  // Preferences & Data management
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  importAppData: (rawJson: unknown) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => createDefaultAppData());
  const [timer, setTimer] = useState<TimerState>(() =>
    createDefaultTimerState(DEFAULT_PREFERENCES)
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const timerRef = useRef<TimerState>(timer);
  timerRef.current = timer;

  const dataRef = useRef<AppData>(data);
  dataRef.current = data;

  // Hydrate once on client mount
  useEffect(() => {
    const loaded = loadAppData();
    const restoredTimer = loadTimerState(loaded.data.preferences);
    setData(loaded.data);
    setTimer(restoredTimer);
    if (loaded.error) {
      setStorageError(loaded.error);
    }
    setIsHydrated(true);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    if (!isHydrated || typeof document === "undefined") return;
    const root = document.documentElement;
    if (data.preferences.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [data.preferences.theme, isHydrated]);

  const commitData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next = updater(prev);
      const result = saveAppData(next);
      if (!result.ok && result.error) {
        setStorageError(result.error);
      }
      return next;
    });
  }, []);

  const updateTimerAndPersist = useCallback(
    (updater: (prev: TimerState) => TimerState) => {
      setTimer((prev) => {
        const next = updater(prev);
        saveTimerState(next);
        return next;
      });
    },
    []
  );

  // Record a completed focus session safely once
  const recordCompletedSession = useCallback(
    (currentTimer: TimerState, prefs: UserPreferences) => {
      if (currentTimer.mode === "focus") {
        const session: FocusSession = {
          id: createId("session"),
          mode: "focus",
          durationMinutes: Math.max(1, prefs.focusDurationMinutes),
          completedAt: new Date().toISOString(),
          date: toLocalDateString(),
          taskId: currentTimer.selectedTaskId || undefined,
          goalId: currentTimer.selectedGoalId || undefined,
        };
        commitData((prev) => ({
          ...prev,
          focusSessions: [session, ...prev.focusSessions],
        }));
      }
    },
    [commitData]
  );

  // Tick timer using real wall-clock timestamps
  useEffect(() => {
    if (!isHydrated || timer.status !== "running" || !timer.targetEndTime) {
      return;
    }

    const interval = window.setInterval(() => {
      const current = timerRef.current;
      if (current.status !== "running" || !current.targetEndTime) return;

      const secondsLeft = Math.max(
        0,
        Math.ceil((current.targetEndTime - Date.now()) / 1000)
      );

      if (secondsLeft <= 0) {
        const prefs = dataRef.current.preferences;
        recordCompletedSession(current, prefs);

        const nextMode: TimerMode =
          current.mode === "focus" ? "shortBreak" : "focus";
        const finishedTimer: TimerState = {
          ...current,
          mode: nextMode,
          status: "idle",
          remainingSeconds: getModeDurationSeconds(nextMode, prefs),
          targetEndTime: null,
        };
        setTimer(finishedTimer);
        saveTimerState(finishedTimer);
      } else {
        setTimer((prev) => {
          if (prev.remainingSeconds === secondsLeft) return prev;
          const next = { ...prev, remainingSeconds: secondsLeft };
          saveTimerState(next);
          return next;
        });
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [isHydrated, timer.status, timer.targetEndTime, recordCompletedSession]);

  // Task mutations
  const addTask = useCallback(
    (input: TaskInput) => {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) return;

      const newTask: Task = {
        id: createId("task"),
        title: trimmedTitle,
        description: input.description?.trim() || undefined,
        completed: false,
        priority: input.priority,
        dueDate: input.dueDate || undefined,
        estimatedMinutes:
          typeof input.estimatedMinutes === "number" && input.estimatedMinutes > 0
            ? input.estimatedMinutes
            : undefined,
        category: input.category?.trim() || undefined,
        goalId: input.goalId || undefined,
        createdAt: new Date().toISOString(),
      };

      commitData((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
    },
    [commitData]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, "id" | "createdAt">>) => {
      commitData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== id) return task;
          const nextCompleted =
            typeof updates.completed === "boolean"
              ? updates.completed
              : task.completed;
          return {
            ...task,
            ...updates,
            title:
              typeof updates.title === "string"
                ? updates.title.trim() || task.title
                : task.title,
            completed: nextCompleted,
            completedAt: nextCompleted
              ? task.completedAt || new Date().toISOString()
              : undefined,
          };
        }),
      }));
    },
    [commitData]
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      commitData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== id) return task;
          const nextCompleted = !task.completed;
          return {
            ...task,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    [commitData]
  );

  const deleteTask = useCallback(
    (id: string) => {
      commitData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((task) => task.id !== id),
        focusSessions: prev.focusSessions.map((session) =>
          session.taskId === id ? { ...session, taskId: undefined } : session
        ),
      }));
    },
    [commitData]
  );

  // Goal & Milestone mutations
  const addGoal = useCallback(
    (input: GoalInput): Goal => {
      const milestones: Milestone[] = (input.milestones || [])
        .map((m) => m.title.trim())
        .filter(Boolean)
        .map((title) => ({
          id: createId("ms"),
          title,
          completed: false,
        }));

      const newGoal: Goal = {
        id: createId("goal"),
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        targetDate: input.targetDate || undefined,
        milestones,
        createdAt: new Date().toISOString(),
      };

      commitData((prev) => ({
        ...prev,
        goals: [newGoal, ...prev.goals],
      }));

      return newGoal;
    },
    [commitData]
  );

  const updateGoal = useCallback(
    (
      id: string,
      updates: Partial<Omit<Goal, "id" | "createdAt" | "milestones">>
    ) => {
      commitData((prev) => ({
        ...prev,
        goals: prev.goals.map((goal) =>
          goal.id === id
            ? {
                ...goal,
                ...updates,
                title:
                  typeof updates.title === "string"
                    ? updates.title.trim() || goal.title
                    : goal.title,
              }
            : goal
        ),
      }));
    },
    [commitData]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      commitData((prev) => ({
        ...prev,
        goals: prev.goals.filter((goal) => goal.id !== id),
        tasks: prev.tasks.map((task) =>
          task.goalId === id ? { ...task, goalId: undefined } : task
        ),
        focusSessions: prev.focusSessions.map((session) =>
          session.goalId === id ? { ...session, goalId: undefined } : session
        ),
        journalEntries: prev.journalEntries.map((entry) =>
          entry.goalId === id ? { ...entry, goalId: undefined } : entry
        ),
      }));
    },
    [commitData]
  );

  const addMilestone = useCallback(
    (goalId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      commitData((prev) => ({
        ...prev,
        goals: prev.goals.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                milestones: [
                  ...goal.milestones,
                  { id: createId("ms"), title: trimmed, completed: false },
                ],
              }
            : goal
        ),
      }));
    },
    [commitData]
  );

  const toggleMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      commitData((prev) => ({
        ...prev,
        goals: prev.goals.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                milestones: goal.milestones.map((ms) =>
                  ms.id === milestoneId ? { ...ms, completed: !ms.completed } : ms
                ),
              }
            : goal
        ),
      }));
    },
    [commitData]
  );

  const deleteMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      commitData((prev) => ({
        ...prev,
        goals: prev.goals.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                milestones: goal.milestones.filter((ms) => ms.id !== milestoneId),
              }
            : goal
        ),
      }));
    },
    [commitData]
  );

  // Habit mutations
  const addHabit = useCallback(
    (input: HabitInput) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const newHabit: Habit = {
        id: createId("habit"),
        title: trimmed,
        description: input.description?.trim() || undefined,
        category: input.category?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commitData((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));
    },
    [commitData]
  );

  const updateHabit = useCallback(
    (id: string, updates: Partial<Omit<Habit, "id" | "createdAt">>) => {
      commitData((prev) => ({
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                ...updates,
                title:
                  typeof updates.title === "string"
                    ? updates.title.trim() || habit.title
                    : habit.title,
              }
            : habit
        ),
      }));
    },
    [commitData]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      commitData((prev) => ({
        ...prev,
        habits: prev.habits.filter((habit) => habit.id !== id),
        habitLogs: prev.habitLogs.filter((log) => log.habitId !== id),
      }));
    },
    [commitData]
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, date: string = toLocalDateString()) => {
      commitData((prev) => {
        const exists = prev.habitLogs.some(
          (log) => log.habitId === habitId && log.date === date
        );
        return {
          ...prev,
          habitLogs: exists
            ? prev.habitLogs.filter(
                (log) => !(log.habitId === habitId && log.date === date)
              )
            : [
                ...prev.habitLogs,
                { id: createId("hlog"), habitId, date },
              ],
        };
      });
    },
    [commitData]
  );

  // Journal mutations
  const addJournalEntry = useCallback(
    (input: JournalInput) => {
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        id: createId("journal"),
        date: input.date || toLocalDateString(),
        title: input.title.trim() || "Daily Reflection",
        content: input.content.trim(),
        goalId: input.goalId || undefined,
        tags: input.tags.map((t) => t.trim()).filter(Boolean),
        reflection: input.reflection,
        createdAt: now,
        updatedAt: now,
      };
      commitData((prev) => ({
        ...prev,
        journalEntries: [entry, ...prev.journalEntries],
      }));
    },
    [commitData]
  );

  const updateJournalEntry = useCallback(
    (id: string, updates: Partial<Omit<JournalEntry, "id" | "createdAt">>) => {
      commitData((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                ...updates,
                updatedAt: new Date().toISOString(),
              }
            : entry
        ),
      }));
    },
    [commitData]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      commitData((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.filter((entry) => entry.id !== id),
      }));
    },
    [commitData]
  );

  // Timer actions
  const startTimer = useCallback(() => {
    updateTimerAndPersist((prev) => {
      if (prev.status === "running") return prev;
      const seconds =
        prev.remainingSeconds > 0
          ? prev.remainingSeconds
          : getModeDurationSeconds(prev.mode, dataRef.current.preferences);
      return {
        ...prev,
        status: "running",
        remainingSeconds: seconds,
        targetEndTime: Date.now() + seconds * 1000,
      };
    });
  }, [updateTimerAndPersist]);

  const pauseTimer = useCallback(() => {
    updateTimerAndPersist((prev) => {
      if (prev.status !== "running") return prev;
      const remaining = prev.targetEndTime
        ? Math.max(0, Math.ceil((prev.targetEndTime - Date.now()) / 1000))
        : prev.remainingSeconds;
      return {
        ...prev,
        status: "paused",
        remainingSeconds: remaining,
        targetEndTime: null,
      };
    });
  }, [updateTimerAndPersist]);

  const resetTimer = useCallback(() => {
    const duration = getModeDurationSeconds(
      timerRef.current.mode,
      dataRef.current.preferences
    );
    updateTimerAndPersist((prev) => ({
      ...prev,
      status: "idle",
      remainingSeconds: duration,
      targetEndTime: null,
    }));
  }, [updateTimerAndPersist]);

  const setTimerMode = useCallback(
    (mode: TimerMode) => {
      const duration = getModeDurationSeconds(mode, dataRef.current.preferences);
      updateTimerAndPersist((prev) => ({
        ...prev,
        mode,
        status: "idle",
        remainingSeconds: duration,
        targetEndTime: null,
      }));
    },
    [updateTimerAndPersist]
  );

  const setTimerContext = useCallback(
    (taskId?: string, goalId?: string) => {
      updateTimerAndPersist((prev) => ({
        ...prev,
        selectedTaskId: taskId || undefined,
        selectedGoalId: goalId || undefined,
      }));
    },
    [updateTimerAndPersist]
  );

  const logManualFocusSession = useCallback(
    (
      durationMinutes: number,
      options?: { taskId?: string; goalId?: string; date?: string }
    ) => {
      if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return;
      const session: FocusSession = {
        id: createId("session"),
        mode: "focus",
        durationMinutes: Math.round(durationMinutes),
        completedAt: new Date().toISOString(),
        date: options?.date || toLocalDateString(),
        taskId: options?.taskId || undefined,
        goalId: options?.goalId || undefined,
      };
      commitData((prev) => ({
        ...prev,
        focusSessions: [session, ...prev.focusSessions],
      }));
    },
    [commitData]
  );

  // Preferences & Data actions
  const updatePreferences = useCallback(
    (updates: Partial<UserPreferences>) => {
      commitData((prev) => {
        const nextPrefs: UserPreferences = {
          ...prev.preferences,
          ...updates,
        };
        if (timerRef.current.status === "idle") {
          const nextDuration = getModeDurationSeconds(
            timerRef.current.mode,
            nextPrefs
          );
          updateTimerAndPersist((t) => ({
            ...t,
            remainingSeconds: nextDuration,
          }));
        }
        return {
          ...prev,
          preferences: nextPrefs,
        };
      });
    },
    [commitData, updateTimerAndPersist]
  );

  const importAppData = useCallback(
    (rawJson: unknown): { ok: boolean; error?: string } => {
      if (!rawJson || typeof rawJson !== "object") {
        return { ok: false, error: "Invalid backup JSON format." };
      }
      const candidate = rawJson as Partial<AppData>;
      if (
        !Array.isArray(candidate.tasks) ||
        !Array.isArray(candidate.goals) ||
        !Array.isArray(candidate.habits)
      ) {
        return {
          ok: false,
          error:
            "Backup file is missing required collections (tasks, goals, or habits).",
        };
      }
      const sanitized = sanitizeAppData(candidate);
      const saved = saveAppData(sanitized);
      if (!saved.ok) {
        return { ok: false, error: saved.error || "Failed to save imported data." };
      }
      setData(sanitized);
      setStorageError(null);
      return { ok: true };
    },
    []
  );

  const resetAllData = useCallback(() => {
    clearAllStoredData();
    const freshData = createDefaultAppData();
    const freshTimer = createDefaultTimerState(freshData.preferences);
    setData(freshData);
    setTimer(freshTimer);
    setStorageError(null);
  }, []);

  const dismissStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      timer,
      isHydrated,
      storageError,
      dismissStorageError,
      addTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      addGoal,
      updateGoal,
      deleteGoal,
      addMilestone,
      toggleMilestone,
      deleteMilestone,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      startTimer,
      pauseTimer,
      resetTimer,
      setTimerMode,
      setTimerContext,
      logManualFocusSession,
      updatePreferences,
      importAppData,
      resetAllData,
    }),
    [
      data,
      timer,
      isHydrated,
      storageError,
      dismissStorageError,
      addTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      addGoal,
      updateGoal,
      deleteGoal,
      addMilestone,
      toggleMilestone,
      deleteMilestone,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      startTimer,
      pauseTimer,
      resetTimer,
      setTimerMode,
      setTimerContext,
      logManualFocusSession,
      updatePreferences,
      importAppData,
      resetAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return ctx;
}