"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  CheckSquare,
  Compass,
  LayoutTemplate,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { GoalModal } from "@/components/goals/GoalModal";
import { GoalInput, useApp } from "@/context/AppContext";
import { formatDisplayDate } from "@/lib/dates";
import { ROADMAP_TEMPLATES, RoadmapTemplate } from "@/lib/roadmapTemplates";
import { Goal } from "@/types";

export default function GoalsPage() {
  const {
    data,
    isHydrated,
    addGoal,
    updateGoal,
    deleteGoal,
    addMilestone,
    toggleMilestone,
    deleteMilestone,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>(
    {}
  );

  const tasksByGoal = useMemo(() => {
    const map = new Map<string, typeof data.tasks>();
    for (const task of data.tasks) {
      if (!task.goalId) continue;
      const list = map.get(task.goalId) || [];
      list.push(task);
      map.set(task.goalId, list);
    }
    return map;
  }, [data.tasks]);

  const handleOpenCreate = () => {
    setEditingGoal(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setModalOpen(true);
  };

  const handleModalSubmit = (input: GoalInput) => {
    if (editingGoal) {
      updateGoal(editingGoal.id, {
        title: input.title,
        description: input.description,
        targetDate: input.targetDate,
      });
    } else {
      addGoal(input);
    }
  };

  const handleQuickCreateFromTemplate = (tpl: RoadmapTemplate) => {
    addGoal({
      title: tpl.suggestedTitle,
      description: tpl.description,
      milestones: tpl.milestones.map((m) => ({ title: m, completed: false })),
    });
  };

  const handleAddMilestoneSubmit = (goalId: string) => {
    const text = (milestoneInputs[goalId] || "").trim();
    if (!text) return;
    addMilestone(goalId, text);
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: "" }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Goals &amp; Learning Roadmaps
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Break big learning goals into clear milestones and link actionable tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Starter Roadmap Templates Bar */}
      <section
        aria-label="Roadmap templates"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-semibold">Starter Roadmap Templates</h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Completing milestones tracks roadmap progress—not automatic skill mastery.
          </p>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {ROADMAP_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div>
                <h3 className="text-sm font-medium">{tpl.name}</h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {tpl.description}
                </p>
                <p className="tabular-nums-lining mt-2 text-xs text-[var(--text-muted)]">
                  {tpl.milestones.length} milestones
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleQuickCreateFromTemplate(tpl)}
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Use Template</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Goals List */}
      {!isHydrated ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
          Loading goals...
        </div>
      ) : data.goals.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
          <Compass className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
          <p className="mt-3 text-base font-medium">No learning goals yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-muted)]">
            Create a custom learning goal or click &ldquo;Use Template&rdquo; above to load a structured roadmap like Learn Python.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-accent)]"
          >
            <Plus className="h-4 w-4" />
            <span>Create Learning Goal</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {data.goals.map((goal) => {
            const totalMilestones = goal.milestones.length;
            const completedMilestones = goal.milestones.filter(
              (m) => m.completed
            ).length;
            const progressPct =
              totalMilestones > 0
                ? Math.round((completedMilestones / totalMilestones) * 100)
                : 0;

            const linkedTasks = tasksByGoal.get(goal.id) || [];
            const completedLinkedTasks = linkedTasks.filter(
              (t) => t.completed
            ).length;
            const isConfirmingDelete = confirmDeleteId === goal.id;

            return (
              <article
                key={goal.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                {/* Goal Header */}
                <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-semibold">{goal.title}</h2>
                      {goal.targetDate && (
                        <span className="tabular-nums-lining inline-flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                          <Calendar className="h-3.5 w-3.5" />
                          Target: {formatDisplayDate(goal.targetDate)}
                        </span>
                      )}
                    </div>

                    {goal.description && (
                      <p className="mt-1 text-sm text-[var(--text-muted)]">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  {/* Edit / Delete Controls */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteGoal(goal.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-md bg-[var(--status-overdue)] px-2.5 py-1 text-xs font-medium text-white"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(goal)}
                          aria-label={`Edit goal "${goal.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(goal.id)}
                          aria-label={`Delete goal "${goal.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-muted)]">
                      Milestone Progress ({completedMilestones} of {totalMilestones}{" "}
                      completed)
                    </span>
                    <span className="tabular-nums-lining font-semibold text-[var(--accent-primary)]">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--status-completed)] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Milestones & Associated Tasks Grid */}
                <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Milestones Checklist */}
                  <div className="space-y-2.5 lg:col-span-7">
                    <h3 className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                      Roadmap Milestones
                    </h3>

                    {goal.milestones.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No milestones yet. Add your first step below.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {goal.milestones.map((ms) => (
                          <li
                            key={ms.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => toggleMilestone(goal.id, ms.id)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  ms.completed
                                    ? "border-[var(--status-completed)] bg-[var(--status-completed)] text-white"
                                    : "border-[var(--border-strong)]"
                                }`}
                              >
                                {ms.completed && <Check className="h-3 w-3" />}
                              </span>
                              <span
                                className={`text-sm ${
                                  ms.completed
                                    ? "text-[var(--text-muted)] line-through"
                                    : "text-[var(--text-primary)]"
                                }`}
                              >
                                {ms.title}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteMilestone(goal.id, ms.id)}
                              aria-label={`Remove milestone "${ms.title}"`}
                              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Inline Add Milestone */}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={milestoneInputs[goal.id] || ""}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddMilestoneSubmit(goal.id);
                          }
                        }}
                        placeholder="Add another milestone..."
                        aria-label={`Add milestone to ${goal.title}`}
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddMilestoneSubmit(goal.id)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:opacity-90"
                      >
                        Add Step
                      </button>
                    </div>
                  </div>

                  {/* Linked Tasks */}
                  <div className="space-y-2.5 lg:col-span-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                        Associated Tasks ({completedLinkedTasks}/{linkedTasks.length})
                      </h3>
                      <Link
                        href="/tasks"
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        Manage in Tasks
                      </Link>
                    </div>

                    {linkedTasks.length === 0 ? (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-muted)]">
                        No tasks linked to this goal yet. Link tasks from the Tasks page to track daily work toward this goal.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {linkedTasks.map((task) => (
                          <li
                            key={task.id}
                            className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                          >
                            <CheckSquare
                              className={`h-3.5 w-3.5 shrink-0 ${
                                task.completed
                                  ? "text-[var(--status-completed)]"
                                  : "text-[var(--text-muted)]"
                              }`}
                            />
                            <span
                              className={`truncate ${
                                task.completed
                                  ? "text-[var(--text-muted)] line-through"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {task.title}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <GoalModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingGoal(null);
        }}
        onSubmit={handleModalSubmit}
        editingGoal={editingGoal}
      />
    </div>
  );
}