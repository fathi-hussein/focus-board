import { AppData, ThemeMode, TimerState, UserPreferences } from "@/types";

export const SCHEMA_VERSION = 1;
const DATA_STORAGE_KEY = "focus_board_data_v1";
const TIMER_STORAGE_KEY = "focus_board_timer_v1";

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "light",
  focusDurationMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  userName: "",
};

export function createDefaultAppData(): AppData {
  return {
    version: SCHEMA_VERSION,
    tasks: [],
    goals: [],
    focusSessions: [],
    habits: [],
    habitLogs: [],
    journalEntries: [],
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

export function createDefaultTimerState(
  prefs: UserPreferences = DEFAULT_PREFERENCES
): TimerState {
  return {
    mode: "focus",
    status: "idle",
    remainingSeconds: prefs.focusDurationMinutes * 60,
    targetEndTime: null,
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/**
 * Validates and normalizes parsed JSON into a safe AppData object.
 */
export function sanitizeAppData(raw: unknown): AppData {
  const fallback = createDefaultAppData();
  if (!raw || typeof raw !== "object") return fallback;

  const data = raw as Partial<AppData>;
  const rawPrefs =
    data.preferences && typeof data.preferences === "object"
      ? data.preferences
      : undefined;

  const theme: ThemeMode = rawPrefs?.theme === "dark" ? "dark" : "light";

  const prefs: UserPreferences = {
    theme,
    focusDurationMinutes:
      typeof rawPrefs?.focusDurationMinutes === "number" &&
      rawPrefs.focusDurationMinutes > 0
        ? rawPrefs.focusDurationMinutes
        : DEFAULT_PREFERENCES.focusDurationMinutes,
    shortBreakMinutes:
      typeof rawPrefs?.shortBreakMinutes === "number" &&
      rawPrefs.shortBreakMinutes > 0
        ? rawPrefs.shortBreakMinutes
        : DEFAULT_PREFERENCES.shortBreakMinutes,
    longBreakMinutes:
      typeof rawPrefs?.longBreakMinutes === "number" &&
      rawPrefs.longBreakMinutes > 0
        ? rawPrefs.longBreakMinutes
        : DEFAULT_PREFERENCES.longBreakMinutes,
    userName:
      typeof rawPrefs?.userName === "string" ? rawPrefs.userName : "",
  };

  return {
    version: SCHEMA_VERSION,
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    goals: Array.isArray(data.goals) ? data.goals : [],
    focusSessions: Array.isArray(data.focusSessions) ? data.focusSessions : [],
    habits: Array.isArray(data.habits) ? data.habits : [],
    habitLogs: Array.isArray(data.habitLogs) ? data.habitLogs : [],
    journalEntries: Array.isArray(data.journalEntries) ? data.journalEntries : [],
    preferences: prefs,
  };
}

export function loadAppData(): { data: AppData; error: string | null } {
  if (!isBrowser()) {
    return { data: createDefaultAppData(), error: null };
  }

  try {
    const raw = window.localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      return { data: createDefaultAppData(), error: null };
    }
    const parsed = JSON.parse(raw);
    return { data: sanitizeAppData(parsed), error: null };
  } catch {
    return {
      data: createDefaultAppData(),
      error: "Stored data could not be read and was reset to a clean state.",
    };
  }
}

export function saveAppData(data: AppData): { ok: boolean; error: string | null } {
  if (!isBrowser()) return { ok: true, error: null };

  try {
    window.localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error:
        "Unable to save changes to browser storage (storage may be full or restricted).",
    };
  }
}

export function loadTimerState(prefs: UserPreferences): TimerState {
  const fallback = createDefaultTimerState(prefs);
  if (!isBrowser()) return fallback;

  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<TimerState>;
    const validModes = ["focus", "shortBreak", "longBreak"] as const;
    const mode = validModes.includes(parsed.mode as TimerState["mode"])
      ? (parsed.mode as TimerState["mode"])
      : "focus";

    const status =
      parsed.status === "running" || parsed.status === "paused"
        ? parsed.status
        : "idle";

    let remainingSeconds =
      typeof parsed.remainingSeconds === "number" && parsed.remainingSeconds >= 0
        ? Math.floor(parsed.remainingSeconds)
        : fallback.remainingSeconds;

    const targetEndTime =
      typeof parsed.targetEndTime === "number" ? parsed.targetEndTime : null;

    // Recalculate true remaining time if timer was running before refresh
    if (status === "running" && targetEndTime) {
      remainingSeconds = Math.max(
        0,
        Math.ceil((targetEndTime - Date.now()) / 1000)
      );
    }

    return {
      mode,
      status,
      remainingSeconds,
      targetEndTime,
      selectedTaskId:
        typeof parsed.selectedTaskId === "string"
          ? parsed.selectedTaskId
          : undefined,
      selectedGoalId:
        typeof parsed.selectedGoalId === "string"
          ? parsed.selectedGoalId
          : undefined,
    };
  } catch {
    return fallback;
  }
}

export function saveTimerState(timer: TimerState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  } catch {
    // Ignore storage quota issues for transient timer ticks
  }
}

export function clearAllStoredData(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(DATA_STORAGE_KEY);
  window.localStorage.removeItem(TIMER_STORAGE_KEY);
}