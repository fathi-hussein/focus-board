export type Priority = "low" | "medium" | "high";
export type ThemeMode = "light" | "dark";
export type TimerMode = "focus" | "shortBreak" | "longBreak";

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string; // YYYY-MM-DD (local date)
  estimatedMinutes?: number;
  category?: string;
  goalId?: string;
  createdAt: string; // ISO timestamp
  completedAt?: string; // ISO timestamp
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  targetDate?: string; // YYYY-MM-DD (local date)
  milestones: Milestone[];
  createdAt: string; // ISO timestamp
}

export interface FocusSession {
  id: string;
  mode: TimerMode;
  durationMinutes: number;
  completedAt: string; // ISO timestamp
  date: string; // YYYY-MM-DD (local date)
  taskId?: string;
  goalId?: string;
}

export interface Habit {
  id: string;
  title: string;
  description?: string;
  category?: string;
  createdAt: string; // ISO timestamp
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD (local date)
}

export interface JournalReflection {
  accomplished: string;
  struggled: string;
  learned: string;
  improveTomorrow: string;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD (local date)
  title: string;
  content: string;
  goalId?: string;
  tags: string[];
  reflection?: JournalReflection;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface TimerState {
  mode: TimerMode;
  status: "idle" | "running" | "paused";
  remainingSeconds: number;
  targetEndTime: number | null; // Epoch ms when running
  selectedTaskId?: string;
  selectedGoalId?: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  userName?: string;
}

export interface AppData {
  version: number;
  tasks: Task[];
  goals: Goal[];
  focusSessions: FocusSession[];
  habits: Habit[];
  habitLogs: HabitLog[];
  journalEntries: JournalEntry[];
  preferences: UserPreferences;
}