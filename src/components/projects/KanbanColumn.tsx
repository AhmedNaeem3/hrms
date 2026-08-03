"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";

import { TaskCard } from "@/components/projects/TaskCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { ProjectStatusItem, TaskListItem } from "@/types/project";

interface KanbanColumnProps {
  status: ProjectStatusItem;
  tasks: TaskListItem[];
  canManage: boolean;
  savingTaskId: string | null;
  onOpenTask: (taskId: string) => void;
  onAddTask: () => void;
}

export function KanbanColumn({ status, tasks, canManage, savingTaskId, onOpenTask, onAddTask }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id });

  return (
    <div className="flex h-full min-w-64 flex-1 flex-col gap-3 rounded-lg border border-hairline bg-surface p-3">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusBadge label={status.name} tone={status.color} />
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-hairline-soft px-1.5 text-caption font-medium text-steel">
            {tasks.length}
          </span>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={onAddTask}
            aria-label={`Add task to ${status.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-sm text-steel hover:bg-canvas hover:text-ink"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto rounded-md p-1 transition-colors ${isOver ? "bg-surface-feature" : ""}`}
      >
        <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <p className="px-2 py-4 text-center text-caption text-steel">No tasks</p>
          ) : (
            tasks.map((task) => (
              <TaskCard key={task.id} task={task} onOpen={() => onOpenTask(task.id)} isSaving={savingTaskId === task.id} />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}
