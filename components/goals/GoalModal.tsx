"use client";

import React, { useEffect, useState } from "react";
import { LayoutTemplate, Plus, Trash2, X } from "lucide-react";
import { GoalInput } from "@/context/AppContext";
import { ROADMAP_TEMPLATES } from "@/lib/roadmapTemplates";
import { Goal } from "@/types";

interface DraftMilestone {
  key: string;
  title: string;
  completed: boolean;
}

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: GoalInput) => void;
  editingGoal?: Goal | null;
}

function makeDraftKey(): string {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function GoalModal({
  isOpen,
  onClose,
  onSubmit,
  editingGoal,
}: GoalModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [milestones, setMilestones] = useState<DraftMilestone[]>([]);
  const [newMilestoneText, setNewMilestoneText] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description || "");
      setTargetDate(editingGoal.targetDate || "");
      setMilestones(
        editingGoal.milestones.map((m) => ({
          key: m.id,
          title: m.title,
          completed: m.completed,
        }))
      );
      setSelectedTemplateId("");
    } else {
      setTitle("");
      setDescription("");
      setTargetDate("");
      setMilestones([]);
      setSelectedTemplateId("");
    }
    setNewMilestoneText("");
    setError(null);
  }, [isOpen, editingGoal]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const applyTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = ROADMAP_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    if (!title.trim()) {
      setTitle(tpl.suggestedTitle);
    }
    if (!description.trim()) {
      setDescription(tpl.description);
    }
    setMilestones(
      tpl.milestones.map((mTitle) => ({
        key: makeDraftKey(),
        title: mTitle,
        completed: false,
      }))
    );
    setError(null);
  };

  const handleAddDraftMilestone = () => {
    const trimmed = newMilestoneText.trim();
    if (!trimmed) return;
    setMilestones((prev) => [
      ...prev,
      { key: makeDraftKey(), title: trimmed, completed: false },
    ]);
    setNewMilestoneText("");
  };

  const handleUpdateDraftMilestone = (key: string, nextTitle: string) => {
    setMilestones((prev) =>
      prev.map((m) => (m.key === key ? { ...m, title: nextTitle } : m))
    );
  };

  const handleRemoveDraftMilestone = (key: string) => {
    setMilestones((prev) => prev.filter((m) => m.key !== key));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a learning goal title.");
      return;
    }

    const cleanedMilestones = milestones
      .map((m) => ({
        title: m.title.trim(),
        completed: m.completed,
      }))
      .filter((m) => m.title.length > 0);

    onSubmit({
      title: trimmedTitle,
      description: description.trim() || undefined,
      targetDate: targetDate || undefined,
      milestones: cleanedMilestones,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-[var(--text-primary)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <h2 id="goal-modal-title" className="text-lg font-semibold">
            {editingGoal ? "Edit Learning Goal" : "New Learning Goal"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 px-3 py-2 text-xs font-medium text-[var(--status-overdue)]"
            >
              {error}
            </div>
          )}

          {/* Starter Template Selector (Create Mode) */}
          {!editingGoal && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <LayoutTemplate className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>Start from an Editable Roadmap Template (Optional)</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {ROADMAP_TEMPLATES.map((tpl) => {
                  const active = selectedTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-secondary)] text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="goal-title"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Goal Title *
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Learn Python"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="goal-description"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Description / Why This Matters
            </label>
            <textarea
              id="goal-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What outcome are you working toward?"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="goal-target-date"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Target Date
            </label>
            <input
              id="goal-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:w-56"
            />
          </div>

          {/* Editable Milestones Builder (Create Mode) */}
          {!editingGoal && (
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="new-milestone-input"
                  className="text-xs font-medium text-[var(--text-muted)]"
                >
                  Roadmap Milestones ({milestones.length})
                </label>
                <span className="text-[11px] text-[var(--text-muted)]">
                  You can rename, remove, or add milestones anytime
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="new-milestone-input"
                  type="text"
                  value={newMilestoneText}
                  onChange={(e) => setNewMilestoneText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddDraftMilestone();
                    }
                  }}
                  placeholder="Add a milestone step..."
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDraftMilestone}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {milestones.length > 0 && (
                <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {milestones.map((m, idx) => (
                    <li
                      key={m.key}
                      className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
                    >
                      <span className="tabular-nums-lining w-5 text-xs font-medium text-[var(--text-muted)]">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) =>
                          handleUpdateDraftMilestone(m.key, e.target.value)
                        }
                        aria-label={`Milestone ${idx + 1} title`}
                        className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftMilestone(m.key)}
                        aria-label={`Remove milestone ${m.title}`}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
            >
              {editingGoal ? "Save Goal" : "Create Goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}