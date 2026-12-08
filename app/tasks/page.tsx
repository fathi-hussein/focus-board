"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Compass,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { TaskModal } from "@/components/tasks/TaskModal";
import { TaskInput, useApp } from "@/context/AppContext";
import { formatDisplayDate, isOverdue, toLocalDateString } from "@/lib/dates";
import { Priority, Task } from "@/types";

type StatusFilter = "all" | "active" | "completed" | "overdue";
type PriorityFilter = "all" | Priority;

export default function TasksPage() {
  const {
    data,
    isHydrated,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayStr = toLocalDateString();

  const goalTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data.goals) {
      map.set(g.id, g.title);
    }
    return map;
  }, [data.goals]);

  const counts = useMemo(() => {
    const total = data.tasks.length;
    const completed = data.tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const overdue = data.tasks.filter((t) =>
      isOverdue(t.dueDate, t.completed)
    ).length;
    return { total, active, completed, overdue };
  }, [data.tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return data.tasks.filter((task) => {
      const taskOverdue = isOverdue(task.dueDate, task.completed);

      if (statusFilter === "active" && task.completed) return false;
      if (statusFilter === "completed" && !task.completed) return false;
      if (statusFilter === "overdue" && !taskOverdue) return false;

      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }

      if (q) {
        const goalName = task.goalId
          ? goalTitleMap.get(task.goalId)?.toLowerCase() || ""
          : "";
        const haystack = [
          task.title,
          task.description || "",
          task.category || "",
          goalName,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [data.tasks, statusFilter, priorityFilter, searchQuery, goalTitleMap]);

  const handleOpenCreate = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleModalSubmit = (input: TaskInput) => {
    if (editingTask) {
      updateTask(editingTask.id, input);
    } else {
      addTask(input);
    }
  };

  const getPriorityBadgeStyle = (priority: Priority) => {
    switch (priority) {
      case "high":
        return "border-[var(--status-overdue)]/40 bg-[var(--status-overdue)]/10 text-[var(--status-overdue)]";
      case "medium":
        return "border-[var(--status-warning)]/40 bg-[var(--status-warning)]/15 text-[var(--text-primary)]";
      case "low":
      default:
        return "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]";
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Break down study sessions and action items linked to your goals.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Total</p>
          <p className="tabular-nums-lining mt-1 text-xl font-semibold">
            {isHydrated ? counts.total : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Active</p>
          <p className="tabular-nums-lining mt-1 text-xl font-semibold text-[var(--status-in-progress)]">
            {isHydrated ? counts.active : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Completed
          </p>
          <p className="tabular-nums-lining mt-1 text-xl font-semibold text-[var(--status-completed)]">
            {isHydrated ? counts.completed : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-muted)]">Overdue</p>
          <p className="tabular-nums-lining mt-1 text-xl font-semibold text-[var(--status-overdue)]">
            {isHydrated ? counts.overdue : "—"}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "completed", label: "Completed" },
                { id: "overdue", label: "Overdue" },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-secondary)] text-[var(--text-primary)] ring-1 ring-[var(--accent-sage)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search + Priority Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as PriorityFilter)
              }
              aria-label="Filter by priority"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>
        </div>
      </div>

      {/* Task List */}
      {!isHydrated ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
          Loading tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
          <p className="text-base font-medium">
            {data.tasks.length === 0
              ? "No tasks created yet"
              : "No tasks match your current filters"}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-muted)]">
            {data.tasks.length === 0
              ? "Start by adding a concrete task for today or linking a study item to a learning goal."
              : "Try clearing your search query or switching status and priority filters."}
          </p>
          {data.tasks.length === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-accent)]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Task</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const taskOverdue = isOverdue(task.dueDate, task.completed);
            const isDueToday = task.dueDate === todayStr && !task.completed;
            const linkedGoalTitle = task.goalId
              ? goalTitleMap.get(task.goalId)
              : undefined;
            const isConfirmingDelete = confirmDeleteId === task.id;

            return (
              <div
                key={task.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" as incomplete`
                          : `Mark "${task.title}" as complete`
                      }
                      aria-pressed={task.completed}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                          : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent-primary)]"
                      }`}
                    >
                      {task.completed && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            task.completed
                              ? "text-[var(--text-muted)] line-through"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {task.title}
                        </span>

                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${getPriorityBadgeStyle(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>

                        {taskOverdue && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-overdue)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--status-overdue)]">
                            <AlertCircle className="h-3 w-3" />
                            Overdue
                          </span>
                        )}

                        {isDueToday && (
                          <span className="rounded-md bg-[var(--highlight)]/20 px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                            Due Today
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                          {task.description}
                        </p>
                      )}

                      {/* Metadata Row */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
                        {task.dueDate && (
                          <span className="tabular-nums-lining inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDisplayDate(task.dueDate)}
                          </span>
                        )}

                        {task.estimatedMinutes && (
                          <span className="tabular-nums-lining inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {task.estimatedMinutes} min
                          </span>
                        )}

                        {task.category && (
                          <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px]">
                            {task.category}
                          </span>
                        )}

                        {linkedGoalTitle && (
                          <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                            <Compass className="h-3.5 w-3.5" />
                            {linkedGoalTitle}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex shrink-0 items-center gap-1">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteTask(task.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-md bg-[var(--status-overdue)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(task)}
                          aria-label={`Edit "${task.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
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
      />
    </div>
  );
}