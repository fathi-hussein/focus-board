"use client";

import React, { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { AppData } from "@/types";

interface DailyProgressRingProps {
  data: AppData;
  todayStr: string;
  isHydrated: boolean;
  focusGoalMinutes?: number;
}

interface SignalBreakdown {
  label: string;
  detail: string;
  percent: number;
  weight: number;
}

export function DailyProgressRing({
  data,
  todayStr,
  isHydrated,
  focusGoalMinutes = 60,
}: DailyProgressRingProps) {
  const { overallPercent, signals, hasAnySignal } = useMemo(() => {
    const dueTodayTasks = data.tasks.filter((t) => t.dueDate === todayStr);
    const completedDueToday = dueTodayTasks.filter((t) => t.completed).length;

    const todayHabitIds = new Set(
      data.habitLogs
        .filter((log) => log.date === todayStr)
        .map((log) => log.habitId)
    );
    const completedHabitsToday = data.habits.filter((h) =>
      todayHabitIds.has(h.id)
    ).length;

    const focusMinutesToday = data.focusSessions
      .filter((s) => s.mode === "focus" && s.date === todayStr)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const list: SignalBreakdown[] = [];

    if (dueTodayTasks.length > 0) {
      list.push({
        label: "Tasks Due Today",
        detail: `${completedDueToday}/${dueTodayTasks.length} done`,
        percent: Math.round((completedDueToday / dueTodayTasks.length) * 100),
        weight: 2,
      });
    }

    if (data.habits.length > 0) {
      list.push({
        label: "Daily Habits",
        detail: `${completedHabitsToday}/${data.habits.length} done`,
        percent: Math.round((completedHabitsToday / data.habits.length) * 100),
        weight: 1,
      });
    }

    if (focusMinutesToday > 0 || focusGoalMinutes > 0) {
      const focusPct = Math.min(
        100,
        Math.round((focusMinutesToday / Math.max(1, focusGoalMinutes)) * 100)
      );
      list.push({
        label: "Focus Target",
        detail: `${focusMinutesToday}/${focusGoalMinutes} min`,
        percent: focusPct,
        weight: 1,
      });
    }

    const totalWeight = list.reduce((sum, item) => sum + item.weight, 0);
    const weightedSum = list.reduce(
      (sum, item) => sum + item.percent * item.weight,
      0
    );
    const overall =
      totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

    const activeActivity =
      dueTodayTasks.length > 0 ||
      completedHabitsToday > 0 ||
      focusMinutesToday > 0;

    return {
      overallPercent: overall,
      signals: list,
      hasAnySignal: activeActivity,
    };
  }, [data, todayStr, focusGoalMinutes]);

  const ringData = useMemo(() => {
    const completed = Math.max(0, Math.min(100, overallPercent));
    return [
      { name: "Completed", value: completed },
      { name: "Remaining", value: 100 - completed },
    ];
  }, [overallPercent]);

  return (
    <section
      aria-label="Daily progress circle analytic"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
    >
      <div className="border-b border-[var(--border-subtle)] pb-3.5">
        <h2 className="text-base font-semibold">Today&apos;s Progress Ring</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Weighted across today&apos;s due tasks, daily habits, and {focusGoalMinutes}m focus target
        </p>
      </div>

      {!isHydrated ? (
        <div className="flex h-52 items-center justify-center text-xs text-[var(--text-muted)]">
          Loading daily progress...
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
          {/* Circular Donut Ring */}
          <div className="relative mx-auto h-44 w-44 sm:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ringData}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={56}
                  outerRadius={72}
                  stroke="none"
                  isAnimationActive={false}
                >
                  <Cell fill="var(--status-completed)" />
                  <Cell fill="var(--bg-elevated)" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="tabular-nums-lining text-2xl font-semibold text-[var(--text-primary)]">
                {overallPercent}%
              </span>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {hasAnySignal ? "Today" : "No items yet"}
              </span>
            </div>
          </div>

          {/* Signal Breakdown */}
          <div className="space-y-3 sm:col-span-7">
            {signals.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">
                    {item.label}
                  </span>
                  <span className="tabular-nums-lining text-[var(--text-muted)]">
                    {item.detail} ({item.percent}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}