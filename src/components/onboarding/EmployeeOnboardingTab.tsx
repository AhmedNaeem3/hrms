"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ONBOARDING_TASK_STATUS_LABELS, ONBOARDING_TASK_STATUS_TONE } from "@/constants";
import { useEmployeeOnboardingTasks } from "@/hooks/useOnboarding";
import type { EmployeeOnboardingTabProps, EmployeeOnboardingTaskListItem } from "@/types/onboarding";
import type { DataTableColumn } from "@/types/ui";
import { canManageEmployees } from "@/utils/permissions";

import { AssignOnboardingTemplateDialog } from "./AssignOnboardingTemplateDialog";
import { OnboardingTaskProgressDialog } from "./OnboardingTaskProgressDialog";

export function EmployeeOnboardingTab({
  employeeId,
  viewerEmployeeId,
  viewerRole,
  canAssignTemplate,
  initialTasks,
}: EmployeeOnboardingTabProps) {
  const { tasks, isLoading, reload: load } = useEmployeeOnboardingTasks(employeeId, initialTasks);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<EmployeeOnboardingTaskListItem | null>(null);

  const canManageAny = canManageEmployees(viewerRole);

  const columns: DataTableColumn<EmployeeOnboardingTaskListItem>[] = [
    {
      key: "title",
      header: "Task",
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span>{row.title}</span>
          {row.progressNote ? <span className="text-caption text-steel">{row.progressNote}</span> : null}
        </div>
      ),
    },
    { key: "assignee", header: "Assigned to", render: (row) => row.assigneeName ?? "HR" },
    { key: "due", header: "Due", render: (row) => row.dueDate ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge label={ONBOARDING_TASK_STATUS_LABELS[row.status]} tone={ONBOARDING_TASK_STATUS_TONE[row.status]} />,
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
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) => {
        const canUpdate = canManageAny || (row.assigneeEmployeeId !== null && row.assigneeEmployeeId === viewerEmployeeId);
        if (!canUpdate) return null;

        return (
          <button
            type="button"
            onClick={() => setEditingTask(row)}
            aria-label={`Update progress for ${row.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
          >
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {canAssignTemplate ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
          >
            Assign template
          </button>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        rows={tasks}
        getRowKey={(row) => row.id}
        emptyMessage="No onboarding tasks yet."
        isLoading={isLoading}
      />

      <AssignOnboardingTemplateDialog
        open={isAssignOpen}
        employeeId={employeeId}
        onClose={() => setIsAssignOpen(false)}
        onAssigned={() => {
          setIsAssignOpen(false);
          load();
        }}
      />

      <OnboardingTaskProgressDialog
        open={editingTask !== null}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSaved={() => {
          setEditingTask(null);
          load();
        }}
      />
    </div>
  );
}
