"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { toLocalDateString } from "@/lib/dates";
import { ThemeMode } from "@/types";

export default function SettingsPage() {
  const {
    data,
    isHydrated,
    updatePreferences,
    importAppData,
    resetAllData,
  } = useApp();

  const [userName, setUserName] = useState("");
  const [focusMins, setFocusMins] = useState("25");
  const [shortBreakMins, setShortBreakMins] = useState("5");
  const [longBreakMins, setLongBreakMins] = useState("15");

  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [dataFeedback, setDataFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    setUserName(data.preferences.userName || "");
    setFocusMins(String(data.preferences.focusDurationMinutes));
    setShortBreakMins(String(data.preferences.shortBreakMinutes));
    setLongBreakMins(String(data.preferences.longBreakMinutes));
  }, [isHydrated, data.preferences]);

  const handleThemeSelect = (theme: ThemeMode) => {
    updatePreferences({ theme });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    const f = Number(focusMins);
    const sb = Number(shortBreakMins);
    const lb = Number(longBreakMins);

    if (!Number.isFinite(f) || f < 1 || f > 180) {
      setPrefsError("Focus duration must be between 1 and 180 minutes.");
      return;
    }
    if (!Number.isFinite(sb) || sb < 1 || sb > 60) {
      setPrefsError("Short break must be between 1 and 60 minutes.");
      return;
    }
    if (!Number.isFinite(lb) || lb < 1 || lb > 90) {
      setPrefsError("Long break must be between 1 and 90 minutes.");
      return;
    }

    setPrefsError(null);
    updatePreferences({
      userName: userName.trim(),
      focusDurationMinutes: Math.round(f),
      shortBreakMinutes: Math.round(sb),
      longBreakMinutes: Math.round(lb),
    });

    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 2500);
  };

  const handleExportJson = () => {
    try {
      const payload = JSON.stringify(data, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `focus-board-backup-${toLocalDateString()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDataFeedback({
        type: "success",
        text: "Backup JSON downloaded successfully.",
      });
    } catch {
      setDataFeedback({
        type: "error",
        text: "Unable to generate backup download in this browser.",
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = importAppData(parsed);
      if (!result.ok) {
        setDataFeedback({
          type: "error",
          text: result.error || "Invalid backup file.",
        });
      } else {
        setDataFeedback({
          type: "success",
          text: "Workspace data restored from backup.",
        });
      }
    } catch {
      setDataFeedback({
        type: "error",
        text: "Could not parse JSON file. Ensure you selected a valid Focus Board backup.",
      });
    }
  };

  const handleResetConfirmed = () => {
    resetAllData();
    setConfirmReset(false);
    setDataFeedback({
      type: "success",
      text: "All local workspace data has been cleared and reset to defaults.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Customize theme, Pomodoro intervals, and local JSON backups.
        </p>
      </div>

      {/* Theme Appearance Card */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
        <h2 className="text-base font-semibold">Appearance</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Choose between the calm Forest &amp; Mist light theme or Deep Slate Blue dark mode.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleThemeSelect("light")}
            aria-pressed={data.preferences.theme === "light"}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition-colors ${
              data.preferences.theme === "light"
                ? "border-[var(--accent-primary)] bg-[var(--accent-secondary)]/50"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Sun className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <p className="text-sm font-semibold">Light — Forest &amp; Mist</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Soft sage canvas with deep forest sidebar
                </p>
              </div>
            </div>
            {data.preferences.theme === "light" && (
              <span className="rounded-md bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-on-accent)]">
                Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleThemeSelect("dark")}
            aria-pressed={data.preferences.theme === "dark"}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition-colors ${
              data.preferences.theme === "dark"
                ? "border-[var(--accent-primary)] bg-[var(--accent-secondary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <p className="text-sm font-semibold">
                  Dark — Deep Slate Blue
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Low-glare slate surfaces for evening focus
                </p>
              </div>
            </div>
            {data.preferences.theme === "dark" && (
              <span className="rounded-md bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-on-accent)]">
                Active
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Profile & Timer Preferences */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
        <h2 className="text-base font-semibold">
          Workspace &amp; Pomodoro Intervals
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Set your greeting name and default timer durations in minutes.
        </p>

        <form onSubmit={handleSavePreferences} className="mt-4 space-y-4">
          {prefsError && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 px-3 py-2 text-xs text-[var(--status-overdue)]"
            >
              {prefsError}
            </p>
          )}

          <div>
            <label
              htmlFor="pref-username"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Display Name (Optional)
            </label>
            <input
              id="pref-username"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g., Alex"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:max-w-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pref-focus-mins"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Focus Duration (mins)
              </label>
              <input
                id="pref-focus-mins"
                type="number"
                min={1}
                max={180}
                value={focusMins}
                onChange={(e) => setFocusMins(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pref-short-break"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Short Break (mins)
              </label>
              <input
                id="pref-short-break"
                type="number"
                min={1}
                max={60}
                value={shortBreakMins}
                onChange={(e) => setShortBreakMins(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pref-long-break"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Long Break (mins)
              </label>
              <input
                id="pref-long-break"
                type="number"
                min={1}
                max={90}
                value={longBreakMins}
                onChange={(e) => setLongBreakMins(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-accent)] hover:opacity-95"
            >
              Save Preferences
            </button>
            {prefsSaved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-completed)]">
                <CheckCircle2 className="h-4 w-4" />
                Saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Data Backup, Restore & Reset */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
        <h2 className="text-base font-semibold">Data Backup &amp; Storage</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          All data is stored locally in your browser&apos;s localStorage. Export a JSON backup anytime to move or safeguard your workspace.
        </p>

        {dataFeedback && (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              dataFeedback.type === "success"
                ? "border-[var(--status-completed)] bg-[var(--status-completed)]/10 text-[var(--status-completed)]"
                : "border-[var(--status-overdue)] bg-[var(--status-overdue)]/10 text-[var(--status-overdue)]"
            }`}
          >
            {dataFeedback.text}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Download className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Upload className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>Import JSON Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            aria-label="Import backup JSON file"
            className="hidden"
          />
        </div>

        {/* Destructive Reset */}
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <h3 className="text-xs font-semibold tracking-wide text-[var(--status-overdue)] uppercase">
            Reset Workspace
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Permanently remove all tasks, goals, focus sessions, habits, and journal entries stored in this browser.
          </p>

          <div className="mt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--status-overdue)]/50 px-3.5 py-2 text-xs font-medium text-[var(--status-overdue)] hover:bg-[var(--status-overdue)]/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset All Local Data</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetConfirmed}
                  className="rounded-lg bg-[var(--status-overdue)] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
                >
                  Confirm Permanent Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}