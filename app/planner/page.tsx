"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Plus,
} from "lucide-react";
import { TaskModal } from "@/components/tasks/TaskModal";
import { TaskInput, useApp } from "@/context/AppContext";
import {
  addDays,
  getWeekDates,
  isOverdue,
  parseLocalDate,
  toLocalDateString,
} from "@/lib/dates";
import { Task } from "@/types";

export default function PlannerPage() {
  const { data, isHydrated, addTask, updateTask, toggleTaskComplete } = useApp();

  const todayStr = toLocalDateString();
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState<string>(todayStr);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const weekRangeLabel = useMemo(() => {
    const start = parseLocalDate(weekDates[0]);
    const end = parseLocalDate(weekDates[6]);
    const startText = start.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    const endText = end.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${startText} – ${endText}`;
  }, [weekDates]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const d of weekDates) {
      map.set(d, []);
    }
    for (const task of data.tasks) {
      if (task.dueDate && map.has(task.dueDate)) {
        map.get(task.dueDate)!.push(task);
      }
    }
    return map;
  }, [data.tasks, weekDates]);

  const goalsByTargetDate = useMemo(() => {
    const map = new Map<string, typeof data.goals>();
    for (const goal of data.goals) {
      if (!goal.targetDate) continue;
      const list = map.get(goal.targetDate) || [];
      list.push(goal);
      map.set(goal.targetDate, list);
    }
    return map;
  }, [data.goals]);

  const unscheduledTasks = useMemo(() => {
    return data.tasks.filter((t) => !t.completed && !t.dueDate);
  }, [data.tasks]);

  const weekSummary = useMemo(() => {
    let scheduled = 0;
    let completed = 0;
    let busyDays = 0;

    for (const d of weekDates) {
      const dayTasks = tasksByDate.get(d) || [];
      scheduled += dayTasks.length;
      completed += dayTasks.filter((t) => t.completed).length;

      const totalMinutes = dayTasks.reduce(
        (sum, t) => sum + (t.estimatedMinutes || 0),
        0
      );
      if (dayTasks.length >= 3 || totalMinutes >= 120) {
        busyDays += 1;
      }
    }

    return {
      scheduled,
      completed,
      pending: scheduled - completed,
      busyDays,
    };
  }, [weekDates, tasksByDate]);

  const openNewTaskForDate = (dateStr: string) => {
    setEditingTask(null);
    setModalDate(dateStr);
    setModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setModalDate(task.dueDate || todayStr);
    setModalOpen(true);
  };

  const handleModalSubmit = (input: TaskInput) => {
    if (editingTask) {
      updateTask(editingTask.id, input);
    } else {
      addTask(input);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Week Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Weekly Planner
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Plan study blocks across the week, spot heavy days, and track deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate((prev) => addDays(prev, -7))}
            aria-label="Previous week"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAnchorDate(todayStr)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            Current Week
          </button>

          <button
            type="button"
            onClick={() => setAnchorDate((prev) => addDays(prev, 7))}
            aria-label="Next week"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Week Range & Summary Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] uppercase">
            Selected Week
          </p>
          <p className="tabular-nums-lining mt-0.5 text-base font-semibold">
            {weekRangeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-[var(--text-muted)]">Scheduled: </span>
            <span className="tabular-nums-lining font-semibold">
              {isHydrated ? weekSummary.scheduled : "—"}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Completed: </span>
            <span className="tabular-nums-lining font-semibold text-[var(--status-completed)]">
              {isHydrated ? weekSummary.completed : "—"}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Pending: </span>
            <span className="tabular-nums-lining font-semibold text-[var(--status-in-progress)]">
              {isHydrated ? weekSummary.pending : "—"}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Busy Days: </span>
            <span className="tabular-nums-lining font-semibold text-[var(--status-warning)]">
              {isHydrated ? weekSummary.busyDays : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* 7-Day Grid */}
      {!isHydrated ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
          Loading weekly schedule...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {weekDates.map((dateStr) => {
            const dayTasks = tasksByDate.get(dateStr) || [];
            const dayGoals = goalsByTargetDate.get(dateStr) || [];
            const isToday = dateStr === todayStr;

            const totalMinutes = dayTasks.reduce(
              (sum, t) => sum + (t.estimatedMinutes || 0),
              0
            );
            const isBusy = dayTasks.length >= 3 || totalMinutes >= 120;

            const dateObj = parseLocalDate(dateStr);
            const weekdayName = dateObj.toLocaleDateString(undefined, {
              weekday: "short",
            });
            const dayLabel = dateObj.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });

            return (
              <section
                key={dateStr}
                aria-label={`${weekdayName} ${dayLabel}`}
                className={`flex flex-col justify-between rounded-xl border bg-[var(--bg-card)] p-4 ${
                  isToday
                    ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40"
                    : "border-[var(--border-subtle)]"
                }`}
              >
                <div>
                  {/* Day Header */}
                  <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">
                          {weekdayName}
                        </span>
                        <span className="tabular-nums-lining text-xs text-[var(--text-muted)]">
                          {dayLabel}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isToday && (
                          <span className="rounded bg-[var(--accent-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                            Today
                          </span>
                        )}
                        {isBusy && (
                          <span className="rounded bg-[var(--status-warning)]/20 px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)]">
                            Busy Day
                          </span>
                        )}
                        {totalMinutes > 0 && (
                          <span className="tabular-nums-lining text-[11px] text-[var(--text-muted)]">
                            {totalMinutes}m est.
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openNewTaskForDate(dateStr)}
                      aria-label={`Add task for ${weekdayName} ${dayLabel}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {/* Goal Deadlines Landing on This Day */}
                  {dayGoals.length > 0 && (
                    <div className="mt-2.5 space-y-1">
                      {dayGoals.map((goal) => (
                        <div
                          key={goal.id}
                          className="flex items-center gap-1.5 rounded-md bg-[var(--accent-secondary)]/60 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                          <span className="truncate">
                            Goal target: {goal.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tasks Scheduled for This Day */}
                  {dayTasks.length === 0 && dayGoals.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      No tasks scheduled
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2">
                      {dayTasks.map((task) => {
                        const taskOverdue = isOverdue(
                          task.dueDate,
                          task.completed
                        );
                        return (
                          <li
                            key={task.id}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                          >
                            <div className="flex items-start gap-2">
                              <button
                                type="button"
                                onClick={() => toggleTaskComplete(task.id)}
                                aria-label={
                                  task.completed
                                    ? `Mark "${task.title}" incomplete`
                                    : `Mark "${task.title}" complete`
                                }
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  task.completed
                                    ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                                    : "border-[var(--border-strong)] hover:border-[var(--accent-primary)]"
                                }`}
                              >
                                {task.completed && (
                                  <Check className="h-3 w-3" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditTask(task)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p
                                  className={`text-xs font-medium leading-snug ${
                                    task.completed
                                      ? "text-[var(--text-muted)] line-through"
                                      : "text-[var(--text-primary)]"
                                  }`}
                                >
                                  {task.title}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                  <span className="capitalize">
                                    {task.priority}
                                  </span>
                                  {task.estimatedMinutes && (
                                    <span className="tabular-nums-lining inline-flex items-center gap-0.5">
                                      <Clock className="h-3 w-3" />
                                      {task.estimatedMinutes}m
                                    </span>
                                  )}
                                  {taskOverdue && (
                                    <span className="inline-flex items-center gap-0.5 text-[var(--status-overdue)]">
                                      <AlertCircle className="h-3 w-3" />
                                      Overdue
                                    </span>
                                  )}
                                </div>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Unscheduled Active Tasks */}
      {isHydrated && unscheduledTasks.length > 0 && (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-sm font-semibold">
                Unscheduled Active Tasks ({unscheduledTasks.length})
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Tasks without a due date yet—assign them to today or open to pick a date.
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {unscheduledTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => openEditTask(task)}
                  className="min-w-0 flex-1 truncate text-left text-xs font-medium hover:text-[var(--accent-primary)]"
                >
                  {task.title}
                </button>
                <button
                  type="button"
                  onClick={() => updateTask(task.id, { dueDate: todayStr })}
                  className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Schedule Today
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleModalSubmit}
        goals={data.goals}
        editingTask={editingTask}
        defaultDueDate={modalDate}
      />
    </div>
  );
}