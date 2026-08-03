import { Cake } from "lucide-react";
import Link from "next/link";

import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import type { UpcomingBirthdayEntry, UpcomingBirthdaysWidgetProps } from "@/types/employee";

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

function displayName(entry: UpcomingBirthdayEntry): string {
  return entry.preferredName ?? entry.firstName;
}

function relativeLabel(entry: UpcomingBirthdayEntry): string {
  if (entry.daysUntil === 0) return "Today";
  if (entry.daysUntil === 1) return "Tomorrow";
  return `${MONTH_LABELS[entry.birthMonth - 1]} ${entry.birthDay}`;
}

export function UpcomingBirthdaysWidget({ entries }: UpcomingBirthdaysWidgetProps) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-heading-5 text-ink">
          <Cake aria-hidden="true" className="h-4 w-4 text-brand-green-dark" />
          Upcoming birthdays
        </h2>
        <Link href="/people/birthdays" className="text-body-sm text-brand-green-dark hover:underline">
          View all
        </Link>
      </div>

      {entries.length === 0 ? (
        <p className="text-body-sm text-steel">No upcoming birthdays.</p>
      ) : (
        <ul className="flex flex-col gap-1 divide-y divide-hairline-soft">
          {entries.map((entry) => (
            <li key={entry.employeeId} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <EmployeeAvatar avatarUrl={entry.avatarUrl} firstName={entry.firstName} lastName={entry.lastName} size="sm" />
                <span className="text-body-sm font-medium text-ink">
                  {displayName(entry)} {entry.lastName}
                </span>
              </div>
              <span className={`text-caption font-semibold ${entry.daysUntil === 0 ? "text-brand-green-dark" : "text-steel"}`}>
                {relativeLabel(entry)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
