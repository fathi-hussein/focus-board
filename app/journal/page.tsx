"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  Compass,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { formatDisplayDate, toLocalDateString } from "@/lib/dates";
import { JournalEntry } from "@/types";

export default function JournalPage() {
  const {
    data,
    isHydrated,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
  } = useApp();

  const todayStr = toLocalDateString();

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);

  const [date, setDate] = useState(todayStr);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [goalId, setGoalId] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [accomplished, setAccomplished] = useState("");
  const [struggled, setStruggled] = useState("");
  const [learned, setLearned] = useState("");
  const [improveTomorrow, setImproveTomorrow] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [goalFilter, setGoalFilter] = useState("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const goalTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data.goals) {
      map.set(g.id, g.title);
    }
    return map;
  }, [data.goals]);

  const sortedAndFilteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...data.journalEntries]
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.createdAt.localeCompare(a.createdAt);
      })
      .filter((entry) => {
        if (goalFilter !== "all" && entry.goalId !== goalFilter) {
          return false;
        }
        if (q) {
          const haystack = [
            entry.title,
            entry.content,
            entry.tags.join(" "),
            entry.reflection?.accomplished || "",
            entry.reflection?.struggled || "",
            entry.reflection?.learned || "",
            entry.reflection?.improveTomorrow || "",
          ]
            .join(" ")
            .toLowerCase();

          if (!haystack.includes(q)) return false;
        }
        return true;
      });
  }, [data.journalEntries, searchQuery, goalFilter]);

  const openNewComposer = () => {
    setEditingEntry(null);
    setDate(todayStr);
    setTitle("");
    setContent("");
    setGoalId("");
    setTagsInput("");
    setAccomplished("");
    setStruggled("");
    setLearned("");
    setImproveTomorrow("");
    setFormError(null);
    setComposerOpen(true);
  };

  const openEditComposer = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setDate(entry.date);
    setTitle(entry.title);
    setContent(entry.content);
    setGoalId(entry.goalId || "");
    setTagsInput(entry.tags.join(", "));
    setAccomplished(entry.reflection?.accomplished || "");
    setStruggled(entry.reflection?.struggled || "");
    setLearned(entry.reflection?.learned || "");
    setImproveTomorrow(entry.reflection?.improveTomorrow || "");
    setFormError(null);
    setComposerOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const hasReflection =
      accomplished.trim() ||
      struggled.trim() ||
      learned.trim() ||
      improveTomorrow.trim();

    if (!content.trim() && !hasReflection) {
      setFormError(
        "Write a study note or fill out at least one reflection prompt before saving."
      );
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const reflectionPayload = hasReflection
      ? {
          accomplished: accomplished.trim(),
          struggled: struggled.trim(),
          learned: learned.trim(),
          improveTomorrow: improveTomorrow.trim(),
        }
      : undefined;

    if (editingEntry) {
      updateJournalEntry(editingEntry.id, {
        date: date || todayStr,
        title: title.trim() || "Daily Reflection",
        content: content.trim(),
        goalId: goalId || undefined,
        tags: parsedTags,
        reflection: reflectionPayload,
      });
    } else {
      addJournalEntry({
        date: date || todayStr,
        title: title.trim() || "Daily Reflection",
        content: content.trim(),
        goalId: goalId || undefined,
        tags: parsedTags,
        reflection: reflectionPayload,
      });
    }

    setComposerOpen(false);
    setEditingEntry(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Learning Journal &amp; Reflection
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Capture concepts learned, blockers encountered, and daily study reflections.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewComposer}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          <span>New Entry</span>
        </button>
      </div>

      {/* Entry Composer */}
      {composerOpen && (
        <section
          aria-label={editingEntry ? "Edit journal entry" : "New journal entry"}
          className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-card)] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <h2 className="text-base font-semibold">
              {editingEntry ? "Edit Journal Entry" : "New Learning Reflection"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setComposerOpen(false);
                setEditingEntry(null);
              }}
              aria-label="Close entry form"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 px-3 py-2 text-xs font-medium text-[var(--status-overdue)]"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="journal-title"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Entry Title
                </label>
                <input
                  id="journal-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Python Functions & Scope Notes"
                  autoFocus
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="journal-date"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Date
                </label>
                <input
                  id="journal-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="journal-goal"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Related Learning Goal (Optional)
                </label>
                <select
                  id="journal-goal"
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">None</option>
                  {data.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="journal-tags"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="journal-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g., python, functions, debugging"
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            {/* 4 Daily Reflection Prompts */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                Daily Reflection Prompts
              </p>

              <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="refl-accomplished"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    1. What did I accomplish today?
                  </label>
                  <textarea
                    id="refl-accomplished"
                    rows={2}
                    value={accomplished}
                    onChange={(e) => setAccomplished(e.target.value)}
                    placeholder="Completed exercises, built feature, finished chapter..."
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="refl-struggled"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    2. What did I struggle with?
                  </label>
                  <textarea
                    id="refl-struggled"
                    rows={2}
                    value={struggled}
                    onChange={(e) => setStruggled(e.target.value)}
                    placeholder="Concepts that felt unclear or bugs that took extra time..."
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="refl-learned"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    3. What did I learn?
                  </label>
                  <textarea
                    id="refl-learned"
                    rows={2}
                    value={learned}
                    onChange={(e) => setLearned(e.target.value)}
                    placeholder="Key takeaway in your own words..."
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="refl-improve"
                    className="block text-xs font-medium text-[var(--text-primary)]"
                  >
                    4. What should I improve tomorrow?
                  </label>
                  <textarea
                    id="refl-improve"
                    rows={2}
                    value={improveTomorrow}
                    onChange={(e) => setImproveTomorrow(e.target.value)}
                    placeholder="One concrete adjustment for tomorrow's session..."
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="journal-content"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Study Notes / Freeform Entry
              </label>
              <textarea
                id="journal-content"
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write detailed notes, code explanations, or summary points..."
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => {
                  setComposerOpen(false);
                  setEditingEntry(null);
                }}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--text-on-accent)] hover:opacity-95"
              >
                {editingEntry ? "Save Entry" : "Save Reflection"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Goal Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, reflections, or tags..."
            aria-label="Search journal entries"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pr-3 pl-9 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <select
          value={goalFilter}
          onChange={(e) => setGoalFilter(e.target.value)}
          aria-label="Filter entries by learning goal"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
        >
          <option value="all">All Learning Goals</option>
          {data.goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </div>

      {/* Entries Feed */}
      {!isHydrated ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-muted)]">
          Loading journal entries...
        </div>
      ) : sortedAndFilteredEntries.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
          <p className="mt-3 text-base font-medium">
            {data.journalEntries.length === 0
              ? "No journal entries yet"
              : "No entries match your filter"}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-muted)]">
            {data.journalEntries.length === 0
              ? "Writing down what you learned and where you got stuck strengthens long-term retention."
              : "Try clearing your search text or selecting All Learning Goals."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAndFilteredEntries.map((entry) => {
            const linkedGoalTitle = entry.goalId
              ? goalTitleMap.get(entry.goalId)
              : undefined;
            const isConfirmingDelete = confirmDeleteId === entry.id;
            const refl = entry.reflection;
            const hasAnyReflection =
              refl &&
              (refl.accomplished ||
                refl.struggled ||
                refl.learned ||
                refl.improveTomorrow);

            return (
              <article
                key={entry.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
                  <div>
                    <h2 className="text-base font-semibold">{entry.title}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                      <span className="tabular-nums-lining inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDisplayDate(entry.date)}
                      </span>

                      {linkedGoalTitle && (
                        <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                          <Compass className="h-3.5 w-3.5" />
                          {linkedGoalTitle}
                        </span>
                      )}

                      {entry.tags.length > 0 && (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <Tag className="h-3 w-3" />
                          {entry.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px]"
                            >
                              {tag}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteJournalEntry(entry.id);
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
                          onClick={() => openEditComposer(entry)}
                          aria-label={`Edit "${entry.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          aria-label={`Delete "${entry.title}"`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-overdue)]/15 hover:text-[var(--status-overdue)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Reflection Prompt Grid */}
                {hasAnyReflection && refl && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {refl.accomplished && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] font-semibold text-[var(--status-completed)]">
                          Accomplished Today
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                          {refl.accomplished}
                        </p>
                      </div>
                    )}
                    {refl.struggled && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] font-semibold text-[var(--status-warning)]">
                          Struggled With
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                          {refl.struggled}
                        </p>
                      </div>
                    )}
                    {refl.learned && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                          Key Takeaway Learned
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                          {refl.learned}
                        </p>
                      </div>
                    )}
                    {refl.improveTomorrow && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] font-semibold text-[var(--status-in-progress)]">
                          Improve Tomorrow
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                          {refl.improveTomorrow}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Freeform Notes */}
                {entry.content && (
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                    {entry.content}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}