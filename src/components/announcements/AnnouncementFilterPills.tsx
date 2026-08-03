"use client";

import { ANNOUNCEMENT_SCOPE_LABELS, ANNOUNCEMENT_STATUS_LABELS } from "@/constants";
import type { AnnouncementScope, AnnouncementStatus } from "@/enums";

interface AnnouncementFilterPillsProps {
  status: AnnouncementStatus | null;
  onStatusChange: (value: AnnouncementStatus | null) => void;
  scope: AnnouncementScope | null;
  onScopeChange: (value: AnnouncementScope | null) => void;
  showStatusFilter: boolean;
}

const STATUS_OPTIONS: (AnnouncementStatus | null)[] = [null, "DRAFT", "PUBLISHED", "ARCHIVED"];
const SCOPE_OPTIONS: (AnnouncementScope | null)[] = [null, "ORGANIZATION", "DEPARTMENT", "LOCATION"];

function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  labelFor,
}: {
  label: string;
  options: (T | null)[];
  value: T | null;
  onChange: (value: T | null) => void;
  labelFor: (value: T | null) => string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-sm font-medium text-ink">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const isActive = option === value;
          return (
            <button
              key={option ?? "all"}
              type="button"
              onClick={() => onChange(option)}
              aria-pressed={isActive}
              className={`rounded-full border px-3 py-1.5 text-caption font-semibold transition-colors ${
                isActive ? "border-ink bg-ink text-on-dark" : "border-hairline text-steel hover:bg-surface"
              }`}
            >
              {labelFor(option)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AnnouncementFilterPills({
  status,
  onStatusChange,
  scope,
  onScopeChange,
  showStatusFilter,
}: AnnouncementFilterPillsProps) {
  return (
    <div className="flex flex-wrap gap-6">
      {showStatusFilter ? (
        <PillGroup
          label="Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={onStatusChange}
          labelFor={(value) => (value ? ANNOUNCEMENT_STATUS_LABELS[value] : "All")}
        />
      ) : null}
      <PillGroup
        label="Scope"
        options={SCOPE_OPTIONS}
        value={scope}
        onChange={onScopeChange}
        labelFor={(value) => (value ? ANNOUNCEMENT_SCOPE_LABELS[value] : "All")}
      />
    </div>
  );
}
