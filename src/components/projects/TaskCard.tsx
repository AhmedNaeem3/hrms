"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ExternalLink, Loader2 } from "lucide-react";

import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TASK_PRIORITY_LABELS, TASK_PRIORITY_TONE } from "@/constants";
import type { TaskListItem } from "@/types/project";

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

interface TaskCardProps {
  task: TaskListItem;
  onOpen: () => void;
  isSaving?: boolean;
}

export function TaskCard({ task, onOpen, isSaving = false }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      aria-busy={isSaving || undefined}
      className="relative flex flex-col gap-2 rounded-lg border border-hairline bg-canvas p-3 transition-colors hover:border-hairline-strong"
    >
      {isSaving ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center rounded-lg bg-canvas/70"
        >
          <Loader2 className="h-4 w-4 animate-spin text-steel" />
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        {task.priority === "HIGH" || task.priority === "URGENT" ? (
          <StatusBadge label={TASK_PRIORITY_LABELS[task.priority]} tone={TASK_PRIORITY_TONE[task.priority]} />
        ) : (
          <span />
        )}
        {task.externalLink ? <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-steel" /> : null}
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="cursor-pointer text-left text-body-sm font-medium text-ink hover:underline"
      >
        {task.title}
      </button>

      <div className="flex items-center justify-between gap-2">
        {task.dueDate ? (
          <span className={`text-caption ${task.isOverdue ? "font-semibold text-danger-text" : "text-steel"}`}>
            {task.isOverdue ? "Overdue: " : "Due "}
            {task.dueDate}
          </span>
        ) : (
          <span />
        )}
        {task.assignees.length > 0 ? (
          <div className="flex -space-x-2">
            {task.assignees.slice(0, 3).map((assignee) => {
              const [firstName, lastName] = splitName(assignee.name);
              return (
                <EmployeeAvatar
                  key={assignee.employeeId}
                  avatarUrl={assignee.avatarUrl}
                  firstName={firstName}
                  lastName={lastName}
                  size="sm"
                  className="border-2 border-canvas"
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
