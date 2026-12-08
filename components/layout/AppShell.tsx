"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  Flame,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
  Timer,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks/", label: "Tasks", icon: CheckSquare },
  { href: "/planner/", label: "Planner", icon: CalendarDays },
  { href: "/goals/", label: "Goals", icon: Compass },
  { href: "/focus/", label: "Focus Sessions", icon: Timer },
  { href: "/habits/", label: "Habits", icon: Flame },
  { href: "/journal/", label: "Journal", icon: BookOpen },
  { href: "/analytics/", label: "Analytics", icon: BarChart3 },
  { href: "/settings/", label: "Settings", icon: Settings },
];

function normalizePath(path: string): string {
  if (!path || path === "/") return "/";
  return path.endsWith("/") ? path.slice(0, -1) : path;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    data,
    timer,
    isHydrated,
    storageError,
    dismissStorageError,
    updatePreferences,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activePath = normalizePath(pathname || "/");
  const isDark = data.preferences.theme === "dark";

  const toggleTheme = () => {
    updatePreferences({ theme: isDark ? "light" : "dark" });
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activePath]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const showTimerBadge = timer.status === "running" || timer.status === "paused";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-sidebar)] text-[var(--text-sidebar)]">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-sage)]/20 text-[var(--highlight)]">
              <Compass className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              Focus Board
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[var(--text-sidebar-muted)] hover:bg-[var(--bg-sidebar-hover)] hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Timer Status Pill */}
        {showTimerBadge && (
          <div className="mx-3 mt-4">
            <Link
              href="/focus/"
              className="flex items-center justify-between rounded-lg border border-white/10 bg-[var(--bg-sidebar-active)] px-3 py-2 text-xs transition-colors hover:border-white/20"
            >
              <span className="flex items-center gap-2 font-medium text-white">
                <span
                  className={`h-2 w-2 rounded-full ${
                    timer.status === "running"
                      ? "bg-[var(--status-completed)]"
                      : "bg-[var(--status-warning)]"
                  }`}
                />
                {timer.mode === "focus"
                  ? "Focus"
                  : timer.mode === "shortBreak"
                    ? "Short Break"
                    : "Long Break"}
              </span>
              <span className="tabular-nums-lining font-semibold text-[var(--highlight)]">
                {formatClock(timer.remainingSeconds)}
              </span>
            </Link>
          </div>
        )}

        {/* Primary Route Links */}
        <nav aria-label="Primary navigation" className="mt-4 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const normalizedItemHref = normalizePath(item.href);
            const isActive =
              normalizedItemHref === "/"
                ? activePath === "/"
                : activePath === normalizedItemHref ||
                  activePath.startsWith(`${normalizedItemHref}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--bg-sidebar-active)] text-white"
                    : "text-[var(--text-sidebar-muted)] hover:bg-[var(--bg-sidebar-hover)] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? "text-[var(--highlight)]"
                      : "text-[var(--text-sidebar-muted)]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer with Quick Theme Toggle */}
      <div className="space-y-3 border-t border-white/10 px-4 py-4">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[var(--bg-sidebar-hover)] px-3 py-2 text-xs font-medium text-[var(--text-sidebar)] transition-colors hover:border-white/20 hover:text-white"
        >
          <span className="flex items-center gap-2">
            {isHydrated && isDark ? (
              <Sun className="h-4 w-4 text-[var(--highlight)]" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--highlight)]" />
            )}
            <span>
              {isHydrated ? (isDark ? "Light Mode" : "Dark Mode") : "Theme"}
            </span>
          </span>
          <span className="text-[11px] text-[var(--text-sidebar-muted)]">
            {isHydrated ? (isDark ? "Slate" : "Forest") : ""}
          </span>
        </button>

        <p className="px-1 text-[11px] text-[var(--text-sidebar-muted)]">
          Local workspace · Saved in browser
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Slide-Over */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Menu className="h-5 w-5" />
            <span>Focus Board</span>
          </button>

          <div className="flex items-center gap-2">
            {showTimerBadge && (
              <Link
                href="/focus/"
                className="tabular-nums-lining rounded-md bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]"
              >
                {formatClock(timer.remainingSeconds)}
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              {isHydrated && isDark ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Storage Error Alert */}
        {storageError && (
          <div
            role="alert"
            className="mx-4 mt-4 flex items-center justify-between gap-4 rounded-lg border border-[var(--status-overdue)] bg-[var(--bg-card)] px-4 py-3 text-sm sm:mx-6 lg:mx-8"
          >
            <span className="text-[var(--text-primary)]">{storageError}</span>
            <button
              type="button"
              onClick={dismissStorageError}
              className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}