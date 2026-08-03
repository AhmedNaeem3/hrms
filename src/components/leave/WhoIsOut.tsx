"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useWhoIsOut } from "@/hooks/useLeave";
import type { WhoIsOutProps } from "@/types/leave";

const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function WhoIsOut({ initialEntries }: WhoIsOutProps) {
  const { year, month, entries, isLoading, goToPreviousMonth, goToNextMonth } = useWhoIsOut(initialEntries);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={goToPreviousMonth}
          aria-label="Previous month"
          className="flex h-9 w-9 items-center justify-center rounded-sm text-ink hover:bg-surface"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="text-body-sm font-semibold text-ink">
          {MONTH_LABELS[month - 1]} {year}
        </span>
        <button
          type="button"
          onClick={goToNextMonth}
          aria-label="Next month"
          className="flex h-9 w-9 items-center justify-center rounded-sm text-ink hover:bg-surface"
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="list" rows={3} />
      ) : entries.length === 0 ? (
        <p className="text-body-sm text-steel">No one is out this month.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
          {entries.map((entry, index) => (
            <li key={`${entry.employeeId}-${entry.startDate}-${index}`} className="flex items-center justify-between px-4 py-3">
              <div className="flex flex-col">
                <span className="text-body-sm font-medium text-ink">{entry.employeeName}</span>
                <span className="text-caption text-steel">{entry.leaveTypeName}</span>
              </div>
              <span className="text-body-sm text-steel">
                {entry.startDate} – {entry.endDate}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
