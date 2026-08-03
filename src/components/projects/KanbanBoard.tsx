"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { moveTaskStatusAction } from "@/actions/tasks";
import { KanbanColumn } from "@/components/projects/KanbanColumn";
import { TaskCard } from "@/components/projects/TaskCard";
import { TaskDetailDrawer } from "@/components/projects/TaskDetailDrawer";
import { TaskFormDialog } from "@/components/projects/TaskFormDialog";
import type { ProjectStatusItem, TaskListItem } from "@/types/project";

interface KanbanBoardProps {
  projectId: string;
  statuses: ProjectStatusItem[];
  initialTasks: TaskListItem[];
  canManage: boolean;
  canDelete: boolean;
  onRefresh: () => void;
  initialOpenTaskId?: string | null;
}

function statusOf(tasks: TaskListItem[], id: string): string | undefined {
  return tasks.find((task) => task.id === id)?.statusId;
}

export function KanbanBoard({
  projectId,
  statuses,
  initialTasks,
  canManage,
  canDelete,
  onRefresh,
  initialOpenTaskId = null,
}: KanbanBoardProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [syncedTasks, setSyncedTasks] = useState(initialTasks);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(initialOpenTaskId);
  const [addToStatusId, setAddToStatusId] = useState<string | null>(null);

  if (initialTasks !== syncedTasks) {
    setSyncedTasks(initialTasks);
    setTasks(initialTasks);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const tasksByStatus = useMemo(() => {
    const map = new Map<string, TaskListItem[]>();
    for (const status of statuses) map.set(status.id, []);
    for (const task of tasks) {
      const list = map.get(task.statusId) ?? [];
      list.push(task);
      map.set(task.statusId, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.sortOrder - b.sortOrder);
    return map;
  }, [tasks, statuses]);

  const activeTask = tasks.find((task) => task.id === activeTaskId) ?? null;
  const openTask = tasks.find((task) => task.id === openTaskId) ?? null;

  function resolveContainerId(id: string): string | undefined {
    if (statuses.some((status) => status.id === id)) return id;
    return statusOf(tasks, id);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveTaskId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const activeContainer = statusOf(tasks, activeId);
    const overContainer = resolveContainerId(overId);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setTasks((current) => current.map((task) => (task.id === activeId ? { ...task, statusId: overContainer } : task)));
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTaskId(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const targetStatusId = resolveContainerId(overId);
    if (!targetStatusId) return;

    const columnTasks = (tasksByStatus.get(targetStatusId) ?? []).filter((task) => task.id !== activeId);
    const overIndex = columnTasks.findIndex((task) => task.id === overId);
    const insertIndex = overIndex === -1 ? columnTasks.length : overIndex;

    const beforeOrder = columnTasks[insertIndex - 1]?.sortOrder;
    const afterOrder = columnTasks[insertIndex]?.sortOrder;
    const newSortOrder =
      beforeOrder !== undefined && afterOrder !== undefined
        ? (beforeOrder + afterOrder) / 2
        : beforeOrder !== undefined
          ? beforeOrder + 1
          : afterOrder !== undefined
            ? afterOrder - 1
            : 0;

    const previousTasks = tasks;
    setTasks((current) =>
      current.map((task) => (task.id === activeId ? { ...task, statusId: targetStatusId, sortOrder: newSortOrder } : task)),
    );

    setSavingTaskId(activeId);
    try {
      const result = await moveTaskStatusAction(activeId, projectId, targetStatusId, newSortOrder);
      if (!result.success) {
        toast.error(result.message);
        setTasks(previousTasks);
      }
    } finally {
      setSavingTaskId(null);
    }
  }

  function handleChanged() {
    setOpenTaskId(null);
    onRefresh();
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex h-[48vh] min-h-80 gap-4 overflow-x-auto pb-2">
          {statuses.map((status) => (
            <KanbanColumn
              key={status.id}
              status={status}
              tasks={tasksByStatus.get(status.id) ?? []}
              canManage={canManage}
              savingTaskId={savingTaskId}
              onOpenTask={setOpenTaskId}
              onAddTask={() => setAddToStatusId(status.id)}
            />
          ))}
        </div>

        <DragOverlay>{activeTask ? <TaskCard task={activeTask} onOpen={() => {}} /> : null}</DragOverlay>
      </DndContext>

      <TaskDetailDrawer
        open={openTask !== null}
        task={openTask}
        projectId={projectId}
        statuses={statuses}
        canManage={canManage}
        canDelete={canDelete}
        onClose={() => setOpenTaskId(null)}
        onChanged={handleChanged}
      />

      {canManage ? (
        <TaskFormDialog
          open={addToStatusId !== null}
          projectId={projectId}
          statuses={statuses}
          defaultStatusId={addToStatusId}
          onClose={() => setAddToStatusId(null)}
          onCreated={() => {
            setAddToStatusId(null);
            onRefresh();
          }}
        />
      ) : null}
    </>
  );
}
