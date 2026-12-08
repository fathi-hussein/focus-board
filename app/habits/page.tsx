"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { addDays, parseLocalDate, toLocalDateString } from "@/lib/dates";
import { Habit } from "@/types";

const STARTER_HABITS: { title: string; category: string; description: string }[] = [
  {
    title: "Study JavaScript",
    category: "Programming",
    description: "Focused concept study or hands-on exercises",
  },
  {
    title: "Read for 30 minutes",
    category: "Reading",
    description: "Technical documentation, books, or deep-dive articles",
  },
  {
    title: "Practise coding",
    category: "Practice",
    description: "Build small features or solve coding problems without hints",
  },
  {
    title: "Review previous lessons",
    category: "Retention",
    description: "Revisit notes and test recall on earlier topics",
  },
];

function calculateHabitStats(completedDates: Set<string>, todayStr: string) {
  // Current streak: counts consecutive days ending today, or ending yesterday if today isn't logged yet
  let currentStreak = 0;
  let cursor = completedDates.has(todayStr) ? todayStr : addDays(todayStr, -1);

  while (completedDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak across all logged dates
  const sortedDates = Array.from(completedDates).sort();
  let bestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;

  for (const d of sortedDates) {
    if (prevDate && addDays(prevDate, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevDate = d;
  }

  // 14-day consistency percentage
  let last14Count = 0;
  for (let i = 0; i < 14; i++) {
    if (completedDates.has(addDays(todayStr, -i))) {
      last14Count += 1;
    }
  }
  const consistency14d = Math.round((last14Count / 14) * 100);

  return {
    currentStreak,
    bestStreak,
    consistency14d,
    totalCompletions: completedDates.size,
  };
}

export default function HabitsPage() {
  const {
    data,
    isHydrated,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
  } = useApp();

  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayStr = toLocalDateString();

  // Last 7 days ending today (oldest -> today)
  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => addDays(todayStr, idx - 6));
  }, [todayStr]);

  const logsByHabit = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const log of data.habitLogs) {
      let set = map.get(log.habitId);
      if (!set) {
        set = new Set<string>();
        map.set(log.habitId, set);
      }
      set.add(log.date);
    }
    return map;
  }, [data.habitLogs]);

  const overallSummary = useMemo(() => {
    const total = data.habits.length;
    let completedToday = 0;
    for (const h of data.habits) {
      if (logsByHabit.get(h.id)?.has(todayStr)) {
        completedToday += 1;
      }
    }
    return { total, completedToday };
  }, [data.habits, logsByHabit, todayStr]);

  const openCreateForm = () => {
    setEditingHabit(null);
    setTitle("");
    setCategory("");
    setDescription("");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (habit: Habit) => {
    setEditingHabit(habit);
    setTitle(habit.title);
    setCategory(habit.category || "");
    setDescription(habit.description || "");
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError("Please enter a habit title.");
      return;
    }

    if (editingHabit) {
      updateHabit(editingHabit.id, {
        title: trimmed,
        category: category.trim() || undefined,
        description: description.trim() || undefined,
      });
    } else {
      addHabit({
        title: trimmed,
        category: category.trim() || undefined,
        description: description.trim() || undefined,
      });
    }

    setFormOpen(false);
    setEditingHabit(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Habit Tracker</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Build steady daily learning habits and track consistency without pressure.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Completed Today
          </p>
          <p className="tabular-nums-lining mt-1 text-2xl font-semibold text-[var(--status-completed)]">
            {isHydrated
              ? `${overallSummary.completedToday} / ${overallSummary.total}`
              : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Active Habits
          </p>
          <p className="tabular-nums-lining mt-1 text-2xl font-semibold">
            {isHydrated ? overallSummary.total : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Total Check-Ins Logged
          </p>
          <p className="tabular-nums-lining mt-1 text-2xl font-semibold">
            {isHydrated ? data.habitLogs.length : "—"}
          </p>
        </div>
      </div>

      {/* Inline Create / Edit Form Card */}
      {formOpen && (
        <section
          aria-label={editingHabit ? "Edit habit" : "Create habit"}
          className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-card)] p-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-base font-semibold">
              {editingHabit ? "Edit Habit" : "Create Habit"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingHabit(null);
              }}
              aria-label="Close form"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 px-3 py-2 text-xs text-[var(--status-overdue)]"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="habit-title"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Habit Name *
                </label>
                <input
                  id="habit-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Read for 30 minutes"
                  autoFocus
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="habit-category"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Category (Optional)
                </label>
                <input
                  id="habit-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., Coding, Reading, Review"
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="habit-description"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Description (Optional)
              </label>
              <input
                id="habit-description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does completing this habit look like?"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingHabit(null);
                }}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--text-on-accent)] hover:opacity-95"
              >
                {editingHabit ? "Save Changes" : "Add Habit"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Quick Starter Habits (Shown when user has fewer than 2 habits) */}
      {isHydrated && data.habits.length < 2 && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-semibold">
              Quick-Add Learning Habits
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {STARTER_HABITS.map((preset) => {
              const alreadyExists = data.habits.some(
                (h) => h.title.toLowerCase() === preset.title.toLowerCase()
              );
              return (
                <button
                  key={preset.title}
                  type="button"
                  disabled={alreadyExists}
                  onClick={() => addHabit(preset)}
                  className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-left transition-colors hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div>
                    <p className="text-xs font-semibold">{preset.title}</p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {preset.description}
                    </p>
                  </div>
                  <span className="mt-2.5 text-[11px] font-medium text-[var(--accent-primary)]">
                    {alreadyExists ? "Added" : "+ Add habit"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Habit Cards */}
      {!isHydrated ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
          Loading habits...
        </div>
      ) : data.habits.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
          <Flame className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
          <p className="mt-3 text-base font-medium">No habits tracked yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-muted)]">
            Add a daily habit above—missing a day never breaks your progress permanently; just pick back up tomorrow.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.habits.map((habit) => {
            const completedSet = logsByHabit.get(habit.id) || new Set<string>();
            const doneToday = completedSet.has(todayStr);
            const stats = calculateHabitStats(completedSet, todayStr);
            const isConfirmingDelete = confirmDeleteId === habit.id;

            return (
              <article
                key={habit.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  {/* Left: Check-in button & Habit Info */}
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleHabitCompletion(habit.id, todayStr)}
                      aria-pressed={doneToday}
                      aria-label={
                        doneToday
                          ? `Unmark "${habit.title}" for today`
                          : `Complete "${habit.title}" for today`
                      }
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        doneToday
                          ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                          : "border-[var(--border-strong)] hover:border-[var(--accent-primary)]"
                      }`}
                    >
                      {doneToday && <Check className="h-4 w-4" />}
                    </button>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">{habit.title}</h2>
                        {habit.category && (
                          <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                            {habit.category}
                          </span>
                        )}
                      </div>
                      {habit.description && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {habit.description}
                        </p>
                      )}

                      {/* Streak & Consistency Readout */}
                      <div className="tabular-nums-lining mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                          <Flame className="h-3.5 w-3.5 text-[var(--highlight)]" />
                          {stats.currentStreak} day streak
                        </span>
                        <span>Best: {stats.bestStreak}d</span>
                        <span>14d consistency: {stats.consistency14d}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: 7-Day History Pills + Edit/Delete */}
                  <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                    <div
                      className="flex items-center gap-1.5"
                      aria-label="Last 7 days completion"
                    >
                      {last7Days.map((dayStr) => {
                        const checked = completedSet.has(dayStr);
                        const dObj = parseLocalDate(dayStr);
                        const dayShort = dObj.toLocaleDateString(undefined, {
                          weekday: "narrow",
                        });
                        const isToday = dayStr === todayStr;

                        return (
                          <button
                            key={dayStr}
                            type="button"
                            onClick={() =>
                              toggleHabitCompletion(habit.id, dayStr)
                            }
                            title={`${dayStr}${checked ? " (Completed)" : ""}`}
                            aria-label={`${habit.title} on ${dayStr}`}
                            aria-pressed={checked}
                            className={`flex h-8 w-8 flex-col items-center justify-center rounded-lg border text-[11px] font-medium transition-colors ${
                              checked
                                ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                                : isToday
                                  ? "border-[var(--accent-primary)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span>{dayShort}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              deleteHabit(habit.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md bg-[var(--status-overdue)] px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-muted)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(habit)}
                            aria-label={`Edit "${habit.title}"`}
                            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(habit.id)}
                            aria-label={`Delete "${habit.title}"`}
                            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}