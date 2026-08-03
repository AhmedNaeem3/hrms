"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { assignTaskAction, deleteTaskAction, moveTaskStatusAction, unassignTaskAction, updateTaskAction } from "@/actions/tasks";
import { TaskAssigneePicker } from "@/components/projects/TaskAssigneePicker";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Drawer } from "@/components/shared/Drawer";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { FormField } from "@/components/shared/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TASK_PRIORITY_LABELS, TASK_PRIORITY_TONE } from "@/constants";
import type { ProjectStatusItem, TaskListItem } from "@/types/project";
import { updateTaskSchema, type UpdateTaskFormValues, type UpdateTaskInput } from "@/utils/validations";

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

interface TaskDetailDrawerProps {
  open: boolean;
  task: TaskListItem | null;
  projectId: string;
  statuses: ProjectStatusItem[];
  canManage: boolean;
  canDelete: boolean;
  onClose: () => void;
  onChanged: () => void;
}

export function TaskDetailDrawer({ open, task, projectId, statuses, canManage, canDelete, onClose, onChanged }: TaskDetailDrawerProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMovingStatus, setIsMovingStatus] = useState(false);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [syncedTaskId, setSyncedTaskId] = useState<string | null>(null);

  const {
    register,
    reset,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateTaskFormValues, unknown, UpdateTaskInput>({
    resolver: zodResolver(updateTaskSchema),
    defaultValues: { title: "", description: "", priority: "MEDIUM", dueDate: null, externalLink: null },
  });

  if (task && task.id !== syncedTaskId) {
    setSyncedTaskId(task.id);
    setAssigneeIds(task.assignees.map((assignee) => assignee.employeeId));
  }

  useEffect(() => {
    if (!task) return;
    reset({
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      dueDate: task.dueDate,
      externalLink: task.externalLink,
    });
  }, [task, reset]);

  if (!task) return null;

  async function onSubmit(values: UpdateTaskInput) {
    if (!task) return;
    const result = await updateTaskAction(task.id, projectId, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof UpdateTaskInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Task updated.");
    onChanged();
  }

  async function handleStatusChange(newStatusId: string) {
    if (!task) return;
    setIsMovingStatus(true);
    const result = await moveTaskStatusAction(task.id, projectId, newStatusId, 0);
    setIsMovingStatus(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    onChanged();
  }

  async function handleAssigneesChange(nextIds: string[]) {
    if (!task) return;
    const added = nextIds.filter((id) => !assigneeIds.includes(id));
    const removed = assigneeIds.filter((id) => !nextIds.includes(id));
    setAssigneeIds(nextIds);

    for (const employeeId of removed) {
      const result = await unassignTaskAction(task.id, projectId, employeeId);
      if (!result.success) toast.error(result.message);
    }
    if (added.length > 0) {
      const result = await assignTaskAction(task.id, projectId, added);
      if (!result.success) toast.error(result.message);
    }

    onChanged();
  }

  async function handleDelete() {
    if (!task) return;
    setIsDeleting(true);
    const result = await deleteTaskAction(task.id, projectId);
    setIsDeleting(false);
    setIsDeleteOpen(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Task deleted.");
    onChanged();
    onClose();
  }

  return (
    <Drawer open={open} title={task.title} onClose={onClose} widthClassName="w-full max-w-xl">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge label={TASK_PRIORITY_LABELS[task.priority]} tone={TASK_PRIORITY_TONE[task.priority]} />
          {task.isOverdue ? <StatusBadge label="Overdue" tone="danger" /> : null}

          <select
            value={task.statusId}
            onChange={(event) => handleStatusChange(event.target.value)}
            disabled={isMovingStatus}
            className="ml-auto h-9 rounded-sm border border-hairline-strong bg-canvas px-2 text-body-sm text-ink disabled:opacity-60"
          >
            {statuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.name}
              </option>
            ))}
          </select>
        </div>

        {canManage ? (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <FormField label="Title" htmlFor="detail-title" error={errors.title?.message} required>
              <input id="detail-title" required className={inputClassName} {...register("title")} />
            </FormField>

            <FormField label="Description" htmlFor="detail-description" error={errors.description?.message}>
              <textarea
                id="detail-description"
                rows={4}
                className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
                {...register("description")}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Priority" htmlFor="detail-priority" error={errors.priority?.message} required>
                <select id="detail-priority" className={inputClassName} {...register("priority")}>
                  {(Object.keys(TASK_PRIORITY_LABELS) as (keyof typeof TASK_PRIORITY_LABELS)[]).map((priority) => (
                    <option key={priority} value={priority}>
                      {TASK_PRIORITY_LABELS[priority]}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Due date" htmlFor="detail-due-date" error={errors.dueDate?.message}>
                <input id="detail-due-date" type="date" className={inputClassName} {...register("dueDate")} />
              </FormField>
            </div>

            <FormField label="Reference link" htmlFor="detail-external-link" error={errors.externalLink?.message}>
              <input id="detail-external-link" type="url" placeholder="https://…" className={inputClassName} {...register("externalLink")} />
            </FormField>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
              >
                {isSubmitting ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-3 text-body-sm text-ink">
            {task.description ? <p className="whitespace-pre-wrap">{task.description}</p> : <p className="text-steel">No description.</p>}
            {task.dueDate ? <p className="text-steel">Due {task.dueDate}</p> : null}
          </div>
        )}

        {task.externalLink ? (
          <a
            href={task.externalLink}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-1.5 text-body-sm font-medium text-brand-green-dark hover:underline"
          >
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            {task.externalLink}
          </a>
        ) : null}

        <div className="flex flex-col gap-2">
          <h3 className="text-body-sm font-semibold text-ink">Assignees</h3>
          {canManage ? (
            <TaskAssigneePicker selectedIds={assigneeIds} onChange={handleAssigneesChange} />
          ) : task.assignees.length === 0 ? (
            <p className="text-body-sm text-steel">No one assigned.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {task.assignees.map((assignee) => {
                const [firstName, lastName] = splitName(assignee.name);
                return (
                  <li key={assignee.employeeId} className="flex items-center gap-2.5">
                    <EmployeeAvatar avatarUrl={assignee.avatarUrl} firstName={firstName} lastName={lastName} size="sm" />
                    <span className="text-body-sm text-ink">{assignee.name}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {canDelete ? (
          <div className="border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => setIsDeleteOpen(true)}
              className="flex items-center gap-1.5 text-caption font-medium text-steel hover:text-danger-text"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Delete task
            </button>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete this task?"
        description="This removes the task and all its assignments. This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </Drawer>
  );
}
