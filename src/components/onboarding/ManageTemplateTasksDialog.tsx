"use client";

import { Pencil, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { deleteOnboardingTemplateTask, listOnboardingTemplateTasksAction } from "@/actions/onboarding";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import type { OnboardingAssigneeType } from "@/enums";
import type { ManageTemplateTasksDialogProps, OnboardingTemplateTaskListItem } from "@/types/onboarding";
import type { DataTableColumn } from "@/types/ui";

import { OnboardingTemplateTaskFormDialog } from "./OnboardingTemplateTaskFormDialog";

const ASSIGNEE_TYPE_LABELS: Record<OnboardingAssigneeType, string> = {
  EMPLOYEE: "Employee",
  MANAGER: "Manager",
  HR: "HR",
};

export function ManageTemplateTasksDialog({ open, template, onClose }: ManageTemplateTasksDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [tasks, setTasks] = useState<OnboardingTemplateTaskListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editing, setEditing] = useState<OnboardingTemplateTaskListItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<OnboardingTemplateTaskListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!template) return;

    setIsLoading(true);
    try {
      const result = await listOnboardingTemplateTasksAction(template.id);
      if (result.success && result.data) {
        setTasks(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [template]);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      dialogEl.showModal();
      load();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, load]);

  async function handleDeleteConfirm() {
    if (!pendingDelete) return;

    setIsDeleting(true);
    const result = await deleteOnboardingTemplateTask(pendingDelete.id);
    setIsDeleting(false);
    setPendingDelete(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Task removed.");
    load();
  }

  const columns: DataTableColumn<OnboardingTemplateTaskListItem>[] = [
    { key: "order", header: "#", render: (row) => row.sortOrder },
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "due", header: "Due", render: (row) => `Day ${row.dueDayOffset}` },
    { key: "assignee", header: "Assigned to", render: (row) => ASSIGNEE_TYPE_LABELS[row.defaultAssigneeType] },
    { key: "required", header: "Required", render: (row) => (row.isRequired ? "Yes" : "No") },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing(row);
              setIsFormOpen(true);
            }}
            aria-label={`Edit ${row.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
          >
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPendingDelete(row)}
            aria-label={`Delete ${row.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(48rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
        <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
          Tasks — {template?.name}
        </h2>

        <div className="mt-4 flex flex-col gap-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setIsFormOpen(true);
              }}
              className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
            >
              Add task
            </button>
          </div>

          <DataTable
            columns={columns}
            rows={tasks}
            getRowKey={(row) => row.id}
            emptyMessage="No tasks yet."
            isLoading={isLoading}
          />
        </div>
      </div>

      {template ? (
        <OnboardingTemplateTaskFormDialog
          open={isFormOpen}
          templateId={template.id}
          task={editing}
          onClose={() => setIsFormOpen(false)}
          onSaved={() => {
            setIsFormOpen(false);
            load();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete task?"
        description={`"${pendingDelete?.title}" will be removed from this template. Employees already assigned this template keep their existing tasks.`}
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </dialog>
  );
}
