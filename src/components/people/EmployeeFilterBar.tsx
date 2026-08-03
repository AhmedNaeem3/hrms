"use client";

import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FilterBar } from "@/components/shared/FilterBar";
import { SearchInput } from "@/components/shared/SearchInput";
import { Select } from "@/components/shared/Select";
import { EMPLOYMENT_STATUS_LABELS } from "@/constants";
import type { EmploymentStatus } from "@/enums";
import type { EmployeeFilterBarProps } from "@/types/employee";

const STATUS_OPTIONS = (Object.entries(EMPLOYMENT_STATUS_LABELS) as [EmploymentStatus, string][]).map(
  ([value, label]) => ({ value, label }),
);

const SORT_OPTIONS = [
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "name-desc", label: "Name (Z–A)" },
  { value: "joinDate-desc", label: "Join date (Newest)" },
  { value: "joinDate-asc", label: "Join date (Oldest)" },
];

export function EmployeeFilterBar({ departments, locations, state }: EmployeeFilterBarProps) {
  const currentSort = `${state.sort}-${state.dir}`;

  function handleSortChange(nextValue: string) {
    const [sort, dir] = nextValue.split("-") as ["name" | "joinDate", "asc" | "desc"];
    state.setSort(sort, dir);
  }

  return (
    <div className="flex flex-col gap-3">
      <SearchInput
        ariaLabel="Search employees by name, email, or employee number"
        placeholder="Search employees…"
        value={state.search}
        onChange={state.setSearch}
        onSubmit={state.handleSearch}
        onClear={state.handleClearSearch}
      />
      <FilterBar
        filters={[
          {
            paramName: "department",
            label: "Department",
            value: state.departmentId ?? "",
            options: departments.map((department) => ({ value: department.id, label: department.name })),
            onChange: (value) => state.setDepartmentId(value || null),
          },
          {
            paramName: "location",
            label: "Location",
            value: state.locationId ?? "",
            options: locations.map((location) => ({ value: location.id, label: location.name })),
            onChange: (value) => state.setLocationId(value || null),
          },
          {
            paramName: "status",
            label: "Status",
            value: state.status ?? "",
            options: STATUS_OPTIONS,
            onChange: (value) => state.setStatus((value as EmploymentStatus) || null),
          },
        ]}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Manager</span>
          <EmployeeSelector
            id="filter-manager"
            value={state.managerId}
            label={state.managerLabel}
            onChange={(value, label) => state.setManager(value, label)}
            placeholder="All managers"
            managersOnly
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Sort by</span>
          <Select<string> value={currentSort} onChange={handleSortChange} className="w-48" options={SORT_OPTIONS} />
        </label>
      </FilterBar>
    </div>
  );
}
