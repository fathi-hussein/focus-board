"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CheckSquare, Compass, Flame, Timer } from "lucide-react";
import { DailyProgressRing } from "@/components/analytics/dailyProgressRing";
import { useApp } from "@/context/AppContext";
import { addDays, parseLocalDate, toLocalDateString } from "@/lib/dates";

export default function AnalyticsPage() {
  const { data, isHydrated } = useApp();

  const todayStr = toLocalDateString();

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => addDays(todayStr, idx - 6));
  }, [todayStr]);

  const last7Set = useMemo(() => new Set(last7Days), [last7Days]);

  const summary = useMemo(() => {
    const totalTasks = data.tasks.length;
    const completedTasks = data.tasks.filter((t) => t.completed).length;
    const taskCompletionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const weeklyFocusMinutes = data.focusSessions
      .filter((s) => s.mode === "focus" && last7Set.has(s.date))
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const goalProgressItems = data.goals.map((g) => {
      const total = g.milestones.length;
      const done = g.milestones.filter((m) => m.completed).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        id: g.id,
        title: g.title,
        done,
        total,
        pct,
      };
    });

    const avgGoalProgress =
      goalProgressItems.length > 0
        ? Math.round(
            goalProgressItems.reduce((sum, item) => sum + item.pct, 0) /
              goalProgressItems.length
          )
        : 0;

    const possibleCheckIns = data.habits.length * 7;
    const actualCheckIns =
      possibleCheckIns > 0
        ? data.habitLogs.filter(
            (log) =>
              last7Set.has(log.date) &&
              data.habits.some((h) => h.id === log.habitId)
          ).length
        : 0;
    const habitConsistency7d =
      possibleCheckIns > 0
        ? Math.round((actualCheckIns / possibleCheckIns) * 100)
        : 0;

    return {
      totalTasks,
      completedTasks,
      taskCompletionRate,
      weeklyFocusMinutes,
      goalProgressItems,
      avgGoalProgress,
      habitConsistency7d,
      actualCheckIns,
      possibleCheckIns,
    };
  }, [data, last7Set]);

  const dailyFocusSeries = useMemo(() => {
    const minutesByDate = new Map<string, number>();
    for (const d of last7Days) {
      minutesByDate.set(d, 0);
    }
    for (const s of data.focusSessions) {
      if (s.mode === "focus" && minutesByDate.has(s.date)) {
        minutesByDate.set(
          s.date,
          (minutesByDate.get(s.date) || 0) + s.durationMinutes
        );
      }
    }

    return last7Days.map((dateStr) => {
      const label = parseLocalDate(dateStr).toLocaleDateString(undefined, {
        weekday: "short",
      });
      return {
        date: dateStr,
        day: label,
        minutes: minutesByDate.get(dateStr) || 0,
      };
    });
  }, [data.focusSessions, last7Days]);

  const dailyTaskSeries = useMemo(() => {
    const completedByDate = new Map<string, number>();
    const dueByDate = new Map<string, number>();

    for (const d of last7Days) {
      completedByDate.set(d, 0);
      dueByDate.set(d, 0);
    }

    for (const t of data.tasks) {
      if (t.dueDate && dueByDate.has(t.dueDate)) {
        dueByDate.set(t.dueDate, (dueByDate.get(t.dueDate) || 0) + 1);
      }
      if (t.completed && t.completedAt) {
        const completedLocalDay = toLocalDateString(new Date(t.completedAt));
        if (completedByDate.has(completedLocalDay)) {
          completedByDate.set(
            completedLocalDay,
            (completedByDate.get(completedLocalDay) || 0) + 1
          );
        }
      }
    }

    return last7Days.map((dateStr) => {
      const label = parseLocalDate(dateStr).toLocaleDateString(undefined, {
        weekday: "short",
      });
      return {
        date: dateStr,
        day: label,
        completed: completedByDate.get(dateStr) || 0,
        due: dueByDate.get(dateStr) || 0,
      };
    });
  }, [data.tasks, last7Days]);

  const hasAnyFocusActivity = dailyFocusSeries.some((d) => d.minutes > 0);
  const hasAnyTaskActivity = dailyTaskSeries.some(
    (d) => d.completed > 0 || d.due > 0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Productivity Analytics
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Measure focus time, task completion, habit consistency, and roadmap progress from your real activity.
        </p>
      </div>

      {/* 4 Summary Metric Cards */}
      <section
        aria-label="Analytics summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Task Completion Rate</span>
            <CheckSquare className="h-4 w-4 text-[var(--status-completed)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? `${summary.taskCompletionRate}%` : "—"}
          </p>
          <p className="tabular-nums-lining mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? `${summary.completedTasks} of ${summary.totalTasks} tasks completed`
              : "Loading..."}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Focus Time (7 Days)</span>
            <Timer className="h-4 w-4 text-[var(--status-in-progress)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? `${summary.weeklyFocusMinutes} min` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Logged focus blocks over past 7 days
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Goal Progress</span>
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? `${summary.avgGoalProgress}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? `${summary.goalProgressItems.length} active learning goal${
                  summary.goalProgressItems.length === 1 ? "" : "s"
                }`
              : "Loading..."}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
            <span>Habit Consistency (7d)</span>
            <Flame className="h-4 w-4 text-[var(--highlight)]" />
          </div>
          <p className="tabular-nums-lining mt-2 text-2xl font-semibold">
            {isHydrated ? `${summary.habitConsistency7d}%` : "—"}
          </p>
          <p className="tabular-nums-lining mt-1 text-xs text-[var(--text-muted)]">
            {isHydrated
              ? summary.possibleCheckIns > 0
                ? `${summary.actualCheckIns} of ${summary.possibleCheckIns} habit check-ins`
                : "No habits configured"
              : "Loading..."}
          </p>
        </div>
      </section>

      {/* Row 1: Daily Progress Circle + Weekly Focus Graph Side by Side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DailyProgressRing
            data={data}
            todayStr={todayStr}
            isHydrated={isHydrated}
          />
        </div>

        <section className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <div>
              <h2 className="text-base font-semibold">
                Daily Focus Minutes (Last 7 Days)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Actual focus session minutes per day
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-[var(--text-muted)]" />
          </div>

          {!isHydrated ? (
            <div className="flex h-60 items-center justify-center text-xs text-[var(--text-muted)]">
              Loading chart...
            </div>
          ) : !hasAnyFocusActivity ? (
            <div className="flex h-60 flex-col items-center justify-center px-4 text-center">
              <p className="text-sm font-medium">
                No focus sessions in the last 7 days
              </p>
              <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                Complete a focus block or log study minutes on the Focus Sessions page to see daily trends.
              </p>
            </div>
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyFocusSeries}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-subtle)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                    axisLine={{ stroke: "var(--border-subtle)" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--bg-elevated)", opacity: 0.6 }}
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "var(--text-primary)",
                    }}
                    formatter={(value: unknown) => [`${value} min`, "Focus Time"]}
                  />
                  <Bar
                    dataKey="minutes"
                    fill="var(--accent-primary)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Weekly Task Graph + Goal Roadmap Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <div>
              <h2 className="text-base font-semibold">
                Tasks Completed vs. Due (Last 7 Days)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Daily completions alongside scheduled due dates
              </p>
            </div>
            <CheckSquare className="h-4 w-4 text-[var(--text-muted)]" />
          </div>

          {!isHydrated ? (
            <div className="flex h-60 items-center justify-center text-xs text-[var(--text-muted)]">
              Loading chart...
            </div>
          ) : !hasAnyTaskActivity ? (
            <div className="flex h-60 flex-col items-center justify-center px-4 text-center">
              <p className="text-sm font-medium">
                No task activity in the last 7 days
              </p>
              <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                Schedule due dates or complete tasks on the Tasks page to populate this view.
              </p>
            </div>
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyTaskSeries}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-subtle)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                    axisLine={{ stroke: "var(--border-subtle)" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--bg-elevated)", opacity: 0.6 }}
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "var(--text-primary)",
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="var(--status-completed)"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="due"
                    name="Due Date"
                    fill="var(--status-in-progress)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-5">
          <div className="border-b border-[var(--border-subtle)] pb-3.5">
            <h2 className="text-base font-semibold">Learning Goal Progress</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Calculated directly from completed milestones in each roadmap
            </p>
          </div>

          {!isHydrated ? (
            <p className="py-6 text-sm text-[var(--text-muted)]">
              Loading goal progress...
            </p>
          ) : summary.goalProgressItems.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No learning goals created yet.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {summary.goalProgressItems.map((goal) => (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate font-medium">{goal.title}</span>
                    <span className="tabular-nums-lining shrink-0 text-xs font-semibold text-[var(--accent-primary)]">
                      {goal.pct}% ({goal.done}/{goal.total})
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--status-completed)] transition-all"
                      style={{ width: `${goal.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}