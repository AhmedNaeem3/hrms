"use client";

import { Select } from "@/components/shared/Select";
import type { FilterBarProps } from "@/types/ui";

export function FilterBar({ filters, children }: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      {filters.map((filter) => (
        <label key={filter.paramName} className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">{filter.label}</span>
          <Select<string>
            value={filter.value}
            onChange={filter.onChange}
            className="w-44"
            options={[{ value: "", label: "All" }, ...filter.options]}
          />
        </label>
      ))}
      {children}
    </div>
  );
}
