"use client";

import { useState } from "react";

import type { OnboardingCompletionTrendChartProps } from "@/types/onboarding";

const BAR_AREA_HEIGHT = 96;

function formatDayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function OnboardingCompletionTrendChart({ points, isLoading = false }: OnboardingCompletionTrendChartProps) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const total = points.reduce((sum, point) => sum + point.completedCount, 0);
  const max = Math.max(1, ...points.map((point) => point.completedCount));
  const hovered = points.find((point) => point.date === hoveredDate) ?? null;

  if (isLoading) {
    return <div className="h-44 animate-pulse rounded-sm bg-hairline-soft" />;
  }

  if (points.length === 0) {
    return <p className="text-body-sm text-steel">No completion data yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-body-sm text-steel">Tasks completed per day</p>
          <p className="text-heading-5 text-ink">{total} in the last {points.length} days</p>
        </div>
        <p aria-live="polite" className="text-body-sm text-steel">
          {hovered ? `${formatDayLabel(hovered.date)}: ${hovered.completedCount} completed` : " "}
        </p>
      </div>

      <div
        role="img"
        aria-label={`Tasks completed per day for the last ${points.length} days, totalling ${total}`}
        className="flex items-end gap-0.5 border-b border-hairline"
        style={{ height: BAR_AREA_HEIGHT }}
      >
        {points.map((point) => {
          const heightPx = Math.max(2, Math.round((point.completedCount / max) * BAR_AREA_HEIGHT));
          return (
            <button
              key={point.date}
              type="button"
              onMouseEnter={() => setHoveredDate(point.date)}
              onMouseLeave={() => setHoveredDate((current) => (current === point.date ? null : current))}
              onFocus={() => setHoveredDate(point.date)}
              onBlur={() => setHoveredDate((current) => (current === point.date ? null : current))}
              aria-label={`${formatDayLabel(point.date)}: ${point.completedCount} completed`}
              className="group flex min-w-0.75 flex-1 items-end rounded-t-xs focus:outline-none"
            >
              <span
                className={`w-full rounded-t-xs transition-colors ${
                  hoveredDate === point.date ? "bg-brand-green-dark" : "bg-brand-green-mid"
                }`}
                style={{ height: heightPx }}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-caption text-steel">
        <span>{formatDayLabel(points[0].date)}</span>
        <span>{formatDayLabel(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}
