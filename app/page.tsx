"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Compass,
  Flame,
  Plus,
  Timer,
} from "lucide-react";
import { TaskModal } from "@/components/tasks/TaskModal";
import { TaskInput, useApp } from "@/context/AppContext";
import {
  addDays,
  formatDisplayDate,
  isOverdue,
  toLocalDateString,
} from "@/lib/dates";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const {
    data,
    isHydrated,
    addTask,
    toggleTaskComplete,
    toggleHabitCompletion,
  } = useApp();

  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  const todayStr = toLocalDateString();
  const nextWeekStr = addDays(todayStr, 7);

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, []);

  const stats = useMemo(() => {
    const todayTasks = data.tasks.filter((t) => t.dueDate === todayStr);
    const todayCompleted = todayTasks.filter((t) => t.completed).length;
    const overdueTasks = data.tasks.filter((t) =>
      isOverdue(t.dueDate, t.completed)
    );
    const pendingTotal = data.tasks.filter((t) => !t.completed).length;

    const focusMinutesToday = data.focusSessions
      .filter((s) => s.mode === "focus" && s.date === todayStr)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const todayHabitIds = new Set(
      data.habitLogs
        .filter((log) => log.date === todayStr)
        .map((log) => log.habitId)
    );
    const habitsCompletedToday = data.habits.filter((h) =>
      todayHabitIds.has(h.id)
    ).length;

    const goalPercentages = data.goals.map((g) => {
      if (g.milestones.length === 0) return 0;
      const done = g.milestones.filter((m) => m.completed).length;
      return Math.round((done / g.milestones.length) * 100);
    });
    const avgGoalProgress =
      goalPercentages.length > 0
        ? Math.round(
            goalPercentages.reduce((sum, p) => sum + p, 0) /
              goalPercentages.length
          )
        : 0;

    return {
      todayTasks,
      todayCompleted,
      overdueTasks,
      pendingTotal,
      focusMinutesToday,
      todayHabitIds,
      habitsCompletedToday,
      avgGoalProgress,
    };
  }, [data, todayStr]);

  // Actionable queue: Overdue first, then incomplete tasks due today
  const actionableQueue = useMemo(() => {
    const overdue = stats.overdueTasks;
    const dueTodayIncomplete = stats.todayTasks.filter((t) => !t.completed);
    return [...overdue, ...dueTodayIncomplete];
  }, [stats]);

  // Upcoming deadlines (tasks & goals due in the next 7 days after today)
  const upcomingDeadlines = useMemo(() => {
    const items: {
      id: string;
      title: string;
      date: string;
      kind: "Task" | "Goal";
      href: string;
    }[] = [];

    for (const task of data.tasks) {
      if (
        !task.completed &&
        task.dueDate &&
        task.dueDate > todayStr &&
        task.dueDate <= nextWeekStr
      ) {
        items.push({
          id: task.id,
          title: task.title,
          date: task.dueDate,
          kind: "Task",
          href: "/tasks/",
        });
      }
    }

    for (const goal of data.goals) {
      if (
        goal.targetDate &&
        goal.targetDate >= todayStr &&
        goal.targetDate <= nextWeekStr
      ) {
        items.push({
          id: goal.id,
          title: goal.title,
          date: goal.targetDate,
          kind: "Goal",
          href: "/goals/",
        });
      }
    }

    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  }, [data.tasks, data.goals, todayStr, nextWeekStr]);

  const isBrandNewUser =
    isHydrated &&
    data.tasks.length === 0 &&
    data.goals.length === 0 &&
    data.habits.length === 0 &&
    data.focusSessions.length === 0;

  const greetingName = data.preferences.userName?.trim();

  const handleQuickTaskSubmit = (input: TaskInput) => {
    addTask(input);
  };

  return (
    <div className="space-y-6">
      {/* Top Greeting & Primary Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
            {formattedToday}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {getTimeGreeting()}
            {greetingName ? `, ${greetingName}` : ""}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setQuickTaskOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </button>
          <Link
            href="/focus/"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Timer className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>Start Focus</span>
          </Link>
        </div>
      </div>

      {/* Onboarding Card for First-Time Users */}
      {isBrandNewUser && (
        <section
          aria-label="Getting started"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6"
        >
          <h2 className="text-base font-semibold">
            Welcome to Focus Board
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">
            Move from learning ideas to consistent daily progress in three steps:
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Link
              href="/goals/"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 transition-colors hover:border-[var(--accent-primary)]"
            >
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                Step 1
              </p>
              <p className="mt-1 text-sm font-medium">
                Create a Learning Goal
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Pick an editable roadmap like Learn Python or define your own milestones.
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setQuickTaskOpen(true)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-left transition-colors hover:border-[var(--accent-primary)]"
            >
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                Step 2
              </p>
              <p className="mt-1 text-sm font-medium">
                Schedule Today&apos;s Tasks
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Break your milestone into concrete tasks with due dates and priorities.
              </p>
            </button>
            <Link
              href="/focus/"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 transition-colors hover:border-[var(--accent-primary)]"
            >
              <p className="text-xs font-semibold text-[var(--accent-primary)]">
                Step 3
              </p>
              <p className="mt-1 text-sm font-medium">
                Run a Focus Session
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Work in timed blocks and track real study minutes automatically.
              </p>
            </Link>
          </div>
        </section>
      )}

      {/* 4 Real-Data KPI Cards */}
      <section
        aria-label="Daily summary metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Today&apos;s Tasks</span>
            <CheckSquare className="h-4 w-4 text-[var(--status-completed)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated
              ? `${stats.todayCompleted}/${stats.todayTasks.length}`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? `${stats.pendingTotal} pending total${
                  stats.overdueTasks.length > 0
                    ? ` · ${stats.overdueTasks.length} overdue`
                    : ""
                }`
              : "Loading..."}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Active Goals</span>
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? data.goals.length : "—"}
          </p>
          <p className="tabular-nums-lining mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? data.goals.length > 0
                ? `${stats.avgGoalProgress}% average milestone progress`
                : "No goals defined yet"
              : "Loading..."}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Focus Today</span>
            <Timer className="h-4 w-4 text-[var(--status-in-progress)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? `${stats.focusMinutesToday} min` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Logged from completed focus blocks
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Habits Today</span>
            <Flame className="h-4 w-4 text-[var(--highlight)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated
              ? `${stats.habitsCompletedToday}/${data.habits.length}`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? data.habits.length > 0
                ? "Daily study habits completed"
                : "No habits tracked yet"
              : "Loading..."}
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Actionable Task Queue + Daily Habit Check-In */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div>
                <h2 className="text-base font-semibold">
                  Today &amp; Overdue Queue
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Tasks needing attention today
                </p>
              </div>
              <Link
                href="/tasks/"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>All Tasks</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!isHydrated ? (
              <p className="py-6 text-sm text-[var(--text-muted)]">
                Loading schedule...
              </p>
            ) : actionableQueue.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium">
                  Nothing overdue or pending for today
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Add a task due today or review upcoming items in the weekly planner.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
                {actionableQueue.slice(0, 8).map((task) => {
                  const taskOverdue = isOverdue(task.dueDate, task.completed);
                  return (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(task.id)}
                          aria-label={`Complete "${task.title}"`}
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-primary)]"
                        >
                          {task.completed && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            {taskOverdue && task.dueDate && (
                              <span className="inline-flex items-center gap-1 text-[var(--status-overdue)]">
                                <AlertCircle className="h-3 w-3" />
                                Due {formatDisplayDate(task.dueDate)}
                              </span>
                            )}
                            {!taskOverdue && (
                              <span>Due today</span>
                            )}
                            {task.estimatedMinutes && (
                              <span className="tabular-nums-lining">
                                · {task.estimatedMinutes} min
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium capitalize text-[var(--text-muted)]">
                        {task.priority}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Daily Habits Check-in */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div>
                <h2 className="text-base font-semibold">Daily Study Habits</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Check off today&apos;s recurring routines
                </p>
              </div>
              <Link
                href="/habits/"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>Habit Tracker</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!isHydrated ? (
              <p className="py-4 text-sm text-[var(--text-muted)]">
                Loading habits...
              </p>
            ) : data.habits.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No habits added yet. Create habits like &ldquo;Read for 30 minutes&rdquo; on the Habits page.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {data.habits.map((habit) => {
                  const done = stats.todayHabitIds.has(habit.id);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => toggleHabitCompletion(habit.id, todayStr)}
                      aria-pressed={done}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                        done
                          ? "border-[var(--status-completed)] bg-[var(--accent-secondary)]/50 text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                            : "border-[var(--border-strong)]"
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate font-medium">{habit.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Active Goals & Upcoming Deadlines */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <h2 className="text-base font-semibold">Learning Roadmaps</h2>
              <Link
                href="/goals/"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>Manage Goals</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!isHydrated ? (
              <p className="py-6 text-sm text-[var(--text-muted)]">
                Loading goals...
              </p>
            ) : data.goals.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No active learning goals yet.
              </p>
            ) : (
              <div className="mt-3.5 space-y-4">
                {data.goals.slice(0, 4).map((goal) => {
                  const total = goal.milestones.length;
                  const done = goal.milestones.filter((m) => m.completed).length;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium">{goal.title}</span>
                        <span className="tabular-nums-lining shrink-0 text-xs font-semibold text-[var(--accent-primary)]">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--status-completed)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="tabular-nums-lining text-[11px] text-[var(--text-muted)]">
                        {done} of {total} milestones completed
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <h2 className="text-base font-semibold">Upcoming (Next 7 Days)</h2>
              <Link
                href="/planner/"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>Weekly Planner</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!isHydrated ? (
              <p className="py-6 text-sm text-[var(--text-muted)]">
                Loading deadlines...
              </p>
            ) : upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No tasks or goal target dates scheduled in the next 7 days.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
                {upcomingDeadlines.map((item) => (
                  <li key={`${item.kind}_${item.id}`} className="py-2.5">
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 text-sm hover:text-[var(--accent-primary)]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{item.title}</p>
                        <p className="tabular-nums-lining mt-0.5 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Calendar className="h-3 w-3" />
                          {formatDisplayDate(item.date)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                        {item.kind}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <TaskModal
        isOpen={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        onSubmit={handleQuickTaskSubmit}
        goals={data.goals}
        defaultDueDate={todayStr}
      />
    </div>
  );
}