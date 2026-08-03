"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createTaskAction } from "@/actions/tasks";
import { TaskAssigneePicker } from "@/components/projects/TaskAssigneePicker";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import { TASK_PRIORITY_LABELS } from "@/constants";
import type { TaskPriority } from "@/enums";
import type { ProjectStatusItem } from "@/types/project";
import { createTaskSchema, type CreateTaskFormValues, type CreateTaskInput } from "@/utils/validations";

const PRIORITY_OPTIONS = (Object.keys(TASK_PRIORITY_LABELS) as TaskPriority[]).map((priority) => ({
  value: priority,
  label: TASK_PRIORITY_LABELS[priority],
}));

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

interface TaskFormDialogProps {
  open: boolean;
  projectId: string;
  statuses: ProjectStatusItem[];
  defaultStatusId: string | null;
  onClose: () => void;
  onCreated: () => void;
}

export function TaskFormDialog({ open, projectId, statuses, defaultStatusId, onClose, onCreated }: TaskFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTaskFormValues, unknown, CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "MEDIUM",
      dueDate: null,
      externalLink: null,
      statusId: defaultStatusId ?? statuses.find((status) => status.isDefault)?.id ?? statuses[0]?.id ?? "",
      assigneeEmployeeIds: [],
    },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      setAssigneeIds([]);
      reset({
        title: "",
        description: "",
        priority: "MEDIUM",
        dueDate: null,
        externalLink: null,
        statusId: defaultStatusId ?? statuses.find((status) => status.isDefault)?.id ?? statuses[0]?.id ?? "",
        assigneeEmployeeIds: [],
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultStatusId]);

  async function onSubmit(values: CreateTaskInput) {
    const result = await createTaskAction(projectId, { ...values, assigneeEmployeeIds: assigneeIds });

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateTaskInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Task created.");
    onCreated();
  }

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
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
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
          New task
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Title" htmlFor="task-title" error={errors.title?.message} required>
            <input id="task-title" required className={inputClassName} {...register("title")} />
          </FormField>

          <FormField label="Description" htmlFor="task-description" error={errors.description?.message}>
            <textarea
              id="task-description"
              rows={3}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("description")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Status" htmlFor="task-status" error={errors.statusId?.message} required>
              <Controller
                control={control}
                name="statusId"
                render={({ field }) => (
                  <Select
                    id="task-status"
                    value={field.value}
                    onChange={field.onChange}
                    hasError={!!errors.statusId}
                    options={statuses.map((status) => ({ value: status.id, label: status.name }))}
                  />
                )}
              />
            </FormField>

            <FormField label="Priority" htmlFor="task-priority" error={errors.priority?.message} required>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select id="task-priority" value={field.value} onChange={field.onChange} hasError={!!errors.priority} options={PRIORITY_OPTIONS} />
                )}
              />
            </FormField>

            <FormField label="Due date" htmlFor="task-due-date" error={errors.dueDate?.message}>
              <input id="task-due-date" type="date" className={inputClassName} {...register("dueDate")} />
            </FormField>

            <FormField label="Reference link" htmlFor="task-external-link" error={errors.externalLink?.message}>
              <input id="task-external-link" type="url" placeholder="https://…" className={inputClassName} {...register("externalLink")} />
            </FormField>
          </div>

          <FormField label="Assignees" htmlFor="task-assignees">
            {open ? <TaskAssigneePicker selectedIds={assigneeIds} onChange={setAssigneeIds} /> : null}
          </FormField>

          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
            >
              {isSubmitting ? "Creating…" : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
