"use client";

import { DataTable } from "@/components/shared/DataTable";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ONBOARDING_TASK_STATUS_LABELS, ONBOARDING_TASK_STATUS_TONE } from "@/constants";
import type { OnboardingTaskStatus } from "@/enums";
import { useTeamOnboardingTasks } from "@/hooks/useOnboarding";
import type { EmployeeOnboardingTaskListItem, TeamOnboardingSectionProps } from "@/types/onboarding";
import type { DataTableColumn } from "@/types/ui";
import { canManageEmployees } from "@/utils/permissions";

const STATUS_OPTIONS = (Object.entries(ONBOARDING_TASK_STATUS_LABELS) as [OnboardingTaskStatus, string][]).map(
  ([value, label]) => ({ value, label }),
);

export function TeamOnboardingSection({ viewerRole, initialData }: TeamOnboardingSectionProps) {
  const canToggleScope = canManageEmployees(viewerRole);

  const { items, totalCount, pageSize, page, setPage, scope, setScope, status, setStatus, isLoading } =
    useTeamOnboardingTasks(initialData);

  const columns: DataTableColumn<EmployeeOnboardingTaskListItem>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "title", header: "Task", render: (row) => row.title },
    { key: "assignee", header: "Assigned to", render: (row) => row.assigneeName ?? "HR" },
    { key: "due", header: "Due", render: (row) => row.dueDate ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge label={ONBOARDING_TASK_STATUS_LABELS[row.status]} tone={ONBOARDING_TASK_STATUS_TONE[row.status]} />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row) => (
        <div className="flex items-center gap-2">
          <span
            role="progressbar"
            aria-valuenow={row.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${row.title} ${row.progressPercent}% complete`}
            className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-brand-green-soft"
          >
            <span className="block h-full rounded-full bg-brand-green-mid" style={{ width: `${row.progressPercent}%` }} />
          </span>
          <span className="text-body-sm text-steel">{row.progressPercent}%</span>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {canToggleScope ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setScope("team")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "team" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            My team
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "all" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            All employees
          </button>
        </div>
      ) : null}

      <FilterBar
        filters={[
          {
            paramName: "status",
            label: "Status",
            value: status,
            options: STATUS_OPTIONS,
            onChange: (value) => {
              setStatus((value as OnboardingTaskStatus) || "");
              setPage(1);
            },
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        emptyMessage="No onboarding tasks found."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Tasks" />
    </div>
  );
}
