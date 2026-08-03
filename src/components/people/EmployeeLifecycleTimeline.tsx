import { ArrowRightLeft, CalendarDays, CheckCircle2, DollarSign, LogOut, UserPlus } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { EmployeeTimelineEntry } from "@/types/employee";

const ICONS: Record<EmployeeTimelineEntry["type"], LucideIcon> = {
  JOINED: UserPlus,
  PLACEMENT_CHANGED: ArrowRightLeft,
  COMPENSATION_CHANGED: DollarSign,
  ONBOARDING_COMPLETED: CheckCircle2,
  LEAVE_TAKEN: CalendarDays,
  EXIT: LogOut,
};

function formatDate(value: string): string {
  const date = value.length <= 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function EmployeeLifecycleTimeline({ entries }: { entries: EmployeeTimelineEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <ol className="flex flex-col">
      {entries.map((entry, index) => {
        const Icon = ICONS[entry.type];
        const isLast = index === entries.length - 1;

        return (
          <li key={entry.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-steel">
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              {!isLast ? <span aria-hidden="true" className="w-px flex-1 bg-hairline" /> : null}
            </div>
            <div className={`flex flex-col gap-0.5 ${isLast ? "pb-0" : "pb-6"}`}>
              <p className="text-caption text-steel">{formatDate(entry.date)}</p>
              <p className="text-body-sm font-semibold text-ink">{entry.title}</p>
              {entry.description ? <p className="text-body-sm text-steel">{entry.description}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
