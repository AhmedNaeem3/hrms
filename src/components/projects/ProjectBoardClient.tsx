"use client";

import { useState } from "react";

import { listTasksForProjectAction } from "@/actions/tasks";
import { KanbanBoard } from "@/components/projects/KanbanBoard";
import type { ProjectBoardData } from "@/types/project";

interface ProjectBoardClientProps {
  projectId: string;
  initialData: ProjectBoardData;
  canDelete: boolean;
  initialOpenTaskId: string | null;
}

export function ProjectBoardClient({ projectId, initialData, canDelete, initialOpenTaskId }: ProjectBoardClientProps) {
  const [data, setData] = useState(initialData);

  async function refresh() {
    const result = await listTasksForProjectAction(projectId);
    if (result.success && result.data) setData(result.data);
  }

  return (
    <KanbanBoard
      projectId={projectId}
      statuses={data.statuses}
      initialTasks={data.tasks}
      canManage={data.project.canManage}
      canDelete={canDelete}
      onRefresh={refresh}
      initialOpenTaskId={initialOpenTaskId}
    />
  );
}
