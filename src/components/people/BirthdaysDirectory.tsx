"use client";

import { Cake, PartyPopper } from "lucide-react";
import { useMemo, useState } from "react";

import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { SearchInput } from "@/components/shared/SearchInput";
import { StatCard } from "@/components/shared/StatCard";
import type { BirthdaysDirectoryProps, UpcomingBirthdayEntry } from "@/types/employee";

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

function monthDayLabel(entry: UpcomingBirthdayEntry): string {
  return `${MONTH_LABELS[entry.birthMonth - 1]} ${entry.birthDay}`;
}

function relativeLabel(daysUntil: number): string | null {
  if (daysUntil === 0) return "Today";
  if (daysUntil === 1) return "Tomorrow";
  if (daysUntil <= 7) return `In ${daysUntil} days`;
  return null;
}

export function BirthdaysDirectory({ entries }: BirthdaysDirectoryProps) {
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string | null>(null);

  const currentMonth = new Date().getMonth() + 1;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (departmentId && entry.departmentId !== departmentId) return false;
      if (locationId && entry.locationId !== locationId) return false;
      if (term && !`${entry.firstName} ${entry.lastName}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [entries, search, departmentId, locationId]);

  const todayEntries = useMemo(() => filtered.filter((entry) => entry.daysUntil === 0), [filtered]);

  const monthGroups = useMemo(() => {
    const groups: { month: number; label: string; entries: UpcomingBirthdayEntry[] }[] = [];
    for (let offset = 0; offset < 12; offset++) {
      const month = ((currentMonth - 1 + offset) % 12) + 1;
      const monthEntries = filtered
        .filter((entry) => entry.birthMonth === month)
        .sort((a, b) => a.birthDay - b.birthDay);
      if (monthEntries.length > 0) {
        groups.push({ month, label: MONTH_LABELS[month - 1], entries: monthEntries });
      }
    }
    return groups;
  }, [filtered, currentMonth]);

  const birthdaysThisMonth = entries.filter((entry) => entry.birthMonth === currentMonth).length;
  const nextUp = entries[0] ?? null;

  const hasActiveFilters = search.trim().length > 0 || departmentId !== null || locationId !== null;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={Cake}
        title="No birthdays recorded yet"
        description="Birthdays show up here once a date of birth is added to an employee's Personal tab."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Birthdays this month" value={birthdaysThisMonth} icon={Cake} />
        <StatCard
          label="Next up"
          value={nextUp ? displayName(nextUp) : "—"}
          description={nextUp ? (relativeLabel(nextUp.daysUntil) ?? monthDayLabel(nextUp)) : undefined}
          icon={PartyPopper}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:max-w-sm sm:flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            onSubmit={() => {}}
            onClear={() => setSearch("")}
            placeholder="Search by name…"
            ariaLabel="Search birthdays by name"
          />
        </div>
        <DepartmentSelector id="birthdays-department" value={departmentId} onChange={setDepartmentId} />
        <LocationSelector id="birthdays-location" value={locationId} onChange={setLocationId} />
      </div>

      {todayEntries.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-lg border border-brand-green-dark/20 bg-surface-feature p-6">
          <div className="flex items-center gap-2 text-body-md font-semibold text-brand-green-dark">
            <Cake aria-hidden="true" className="h-5 w-5" />
            {todayEntries.length === 1 ? "Birthday today" : "Birthdays today"}
          </div>
          <ul className="flex flex-wrap gap-4">
            {todayEntries.map((entry) => (
              <li key={entry.employeeId} className="flex items-center gap-3">
                <EmployeeAvatar avatarUrl={entry.avatarUrl} firstName={entry.firstName} lastName={entry.lastName} size="sm" />
                <div className="flex flex-col">
                  <span className="text-body-sm font-semibold text-ink">
                    {displayName(entry)} {entry.lastName}
                  </span>
                  <span className="text-caption text-steel">{entry.departmentName ?? entry.jobTitleName ?? ""}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {monthGroups.length === 0 ? (
        <EmptyState
          title="No birthdays match these filters"
          description="Try a different search term, department, or location."
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDepartmentId(null);
                  setLocationId(null);
                }}
                className="flex h-10 items-center rounded-sm border border-hairline-strong px-4 text-button-md text-ink hover:bg-surface"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {monthGroups.map((group) => (
            <div key={group.month} className="flex flex-col gap-3">
              <h2 className="text-heading-5 text-ink">{group.label}</h2>
              <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
                {group.entries.map((entry) => {
                  const relative = relativeLabel(entry.daysUntil);
                  return (
                    <li key={entry.employeeId} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar avatarUrl={entry.avatarUrl} firstName={entry.firstName} lastName={entry.lastName} size="sm" />
                        <div className="flex flex-col">
                          <span className="text-body-sm font-medium text-ink">
                            {displayName(entry)} {entry.lastName}
                          </span>
                          <span className="text-caption text-steel">
                            {entry.jobTitleName ?? "—"}
                            {entry.departmentName ? ` · ${entry.departmentName}` : ""}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-body-sm text-ink">{monthDayLabel(entry)}</span>
                        {relative ? (
                          <span
                            className={`text-caption font-semibold ${
                              entry.daysUntil === 0 ? "text-brand-green-dark" : "text-steel"
                            }`}
                          >
                            {relative}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
