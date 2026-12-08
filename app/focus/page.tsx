"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Compass,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
} from "lucide-react";
import { getModeDurationSeconds, useApp } from "@/context/AppContext";
import { formatDisplayDate, toLocalDateString } from "@/lib/dates";
import { TimerMode } from "@/types";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function FocusPage() {
  const {
    data,
    timer,
    isHydrated,
    startTimer,
    pauseTimer,
    resetTimer,
    setTimerMode,
    setTimerContext,
    logManualFocusSession,
  } = useApp();

  const [manualMinutes, setManualMinutes] = useState("25");
  const [manualTaskId, setManualTaskId] = useState("");
  const [manualGoalId, setManualGoalId] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  const todayStr = toLocalDateString();

  const activeTasks = useMemo(
    () => data.tasks.filter((t) => !t.completed),
    [data.tasks]
  );

  const taskTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of data.tasks) {
      map.set(t.id, t.title);
    }
    return map;
  }, [data.tasks]);

  const goalTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data.goals) {
      map.set(g.id, g.title);
    }
    return map;
  }, [data.goals]);

  const focusSessionsOnly = useMemo(
    () => data.focusSessions.filter((s) => s.mode === "focus"),
    [data.focusSessions]
  );

  const todayStats = useMemo(() => {
    const todaySessions = focusSessionsOnly.filter((s) => s.date === todayStr);
    const totalMinutes = todaySessions.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    return {
      sessionCount: todaySessions.length,
      totalMinutes,
    };
  }, [focusSessionsOnly, todayStr]);

  const modeTotalSeconds = useMemo(
    () => getModeDurationSeconds(timer.mode, data.preferences),
    [timer.mode, data.preferences]
  );

  const progressPct = useMemo(() => {
    if (modeTotalSeconds <= 0) return 0;
    const elapsed = Math.max(0, modeTotalSeconds - timer.remainingSeconds);
    return Math.min(100, Math.round((elapsed / modeTotalSeconds) * 100));
  }, [modeTotalSeconds, timer.remainingSeconds]);

  const handleManualLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualMinutes);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 600) {
      setManualError("Enter a duration between 1 and 600 minutes.");
      return;
    }
    setManualError(null);
    logManualFocusSession(Math.round(parsed), {
      taskId: manualTaskId || undefined,
      goalId: manualGoalId || undefined,
      date: todayStr,
    });
    setManualMinutes("25");
  };

  const modeLabelMap: Record<TimerMode, string> = {
    focus: "Focus Block",
    shortBreak: "Short Break",
    longBreak: "Long Break",
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Focus Sessions
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Run timed Pomodoro blocks linked to tasks or goals. Timing persists across route changes.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-right">
          <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
            Focused Today
          </p>
          <p className="tabular-nums-lining text-lg font-semibold text-[var(--accent-primary)]">
            {isHydrated ? `${todayStats.totalMinutes} min` : "—"}
          </p>
        </div>
      </div>

      {/* Main Grid: Timer Card + Context & Manual Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Timer Card */}
        <section
          aria-label="Pomodoro timer"
          className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 lg:col-span-7"
        >
          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  mode: "focus",
                  label: `Focus (${data.preferences.focusDurationMinutes}m)`,
                },
                {
                  mode: "shortBreak",
                  label: `Short Break (${data.preferences.shortBreakMinutes}m)`,
                },
                {
                  mode: "longBreak",
                  label: `Long Break (${data.preferences.longBreakMinutes}m)`,
                },
              ] as { mode: TimerMode; label: string }[]
            ).map((item) => {
              const active = timer.mode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setTimerMode(item.mode)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-secondary)] text-[var(--text-primary)] ring-1 ring-[var(--accent-sage)]"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Clock Readout */}
          <div className="my-10 text-center">
            <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
              {modeLabelMap[timer.mode]} ·{" "}
              {timer.status === "running"
                ? "Running"
                : timer.status === "paused"
                  ? "Paused"
                  : "Ready"}
            </p>
            <div
              aria-live="polite"
              className="tabular-nums-lining mt-3 text-6xl font-semibold tracking-tight sm:text-7xl"
            >
              {isHydrated ? formatClock(timer.remainingSeconds) : "25:00"}
            </div>

            {/* Subtle Progress Bar */}
            <div className="mx-auto mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Primary Timer Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {timer.status !== "running" ? (
              <button
                type="button"
                onClick={startTimer}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
              >
                <Play className="h-4 w-4" />
                <span>{timer.status === "paused" ? "Resume" : "Start"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseTimer}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
              >
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              onClick={resetTimer}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Right Column: Session Context + Quick Manual Log */}
        <div className="space-y-6 lg:col-span-5">
          {/* Associate Timer with Task or Goal */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="text-base font-semibold">Session Focus Context</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Choose what this focus block supports so completed sessions stay organized.
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="timer-task-select"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Active Task (Optional)
                </label>
                <select
                  id="timer-task-select"
                  value={timer.selectedTaskId || ""}
                  onChange={(e) =>
                    setTimerContext(
                      e.target.value || undefined,
                      timer.selectedGoalId
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">No specific task</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="timer-goal-select"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Learning Goal (Optional)
                </label>
                <select
                  id="timer-goal-select"
                  value={timer.selectedGoalId || ""}
                  onChange={(e) =>
                    setTimerContext(
                      timer.selectedTaskId,
                      e.target.value || undefined
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">No specific learning goal</option>
                  {data.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Quick Manual Log */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="text-base font-semibold">Log Completed Block</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Record a study block directly if you completed work outside the live countdown.
            </p>

            <form onSubmit={handleManualLogSubmit} className="mt-4 space-y-3">
              {manualError && (
                <p
                  role="alert"
                  className="rounded-lg border border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 px-3 py-2 text-xs text-[var(--status-overdue)]"
                >
                  {manualError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="manual-minutes"
                    className="block text-xs font-medium text-[var(--text-muted)]"
                  >
                    Minutes *
                  </label>
                  <input
                    id="manual-minutes"
                    type="number"
                    min={1}
                    max={600}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-goal"
                    className="block text-xs font-medium text-[var(--text-muted)]"
                  >
                    Goal
                  </label>
                  <select
                    id="manual-goal"
                    value={manualGoalId}
                    onChange={(e) => setManualGoalId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="">None</option>
                    {data.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-task"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Task
                </label>
                <select
                  id="manual-task"
                  value={manualTaskId}
                  onChange={(e) => setManualTaskId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">None</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Focus Session</span>
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Session History */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
          <div>
            <h2 className="text-base font-semibold">Completed Focus Sessions</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {isHydrated
                ? `${todayStats.sessionCount} session${
                    todayStats.sessionCount === 1 ? "" : "s"
                  } completed today`
                : "Loading session history..."}
            </p>
          </div>
          <Timer className="h-4 w-4 text-[var(--text-muted)]" />
        </div>

        {!isHydrated ? (
          <p className="py-6 text-sm text-[var(--text-muted)]">
            Loading sessions...
          </p>
        ) : focusSessionsOnly.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            No completed focus sessions yet. Start a focus block or log a study session above.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
            {focusSessionsOnly.slice(0, 15).map((session) => {
              const taskTitle = session.taskId
                ? taskTitleMap.get(session.taskId)
                : undefined;
              const goalTitle = session.goalId
                ? goalTitleMap.get(session.goalId)
                : undefined;

              return (
                <li
                  key={session.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-completed)]" />
                    <div>
                      <p className="tabular-nums-lining text-sm font-medium">
                        {session.durationMinutes} minute focus session
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span className="tabular-nums-lining inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDisplayDate(session.date)}
                        </span>
                        {taskTitle && <span>Task: {taskTitle}</span>}
                        {goalTitle && (
                          <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                            <Compass className="h-3 w-3" />
                            {goalTitle}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}