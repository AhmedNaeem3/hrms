import { StatCard } from "@/components/shared/StatCard";
import type { ProjectStatusItem, TaskListItem } from "@/types/project";

interface ProjectBoardSummaryProps {
  tasks: TaskListItem[];
  statuses: ProjectStatusItem[];
}

export function ProjectBoardSummary({ tasks, statuses }: ProjectBoardSummaryProps) {
  const terminalIds = new Set(statuses.filter((status) => status.isTerminal).map((status) => status.id));
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => terminalIds.has(task.statusId)).length;
  const overdueTasks = tasks.filter((task) => task.isOverdue).length;
  const completionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="grid grid-cols-3 gap-3">
      <StatCard label="Tasks" value={String(totalTasks)} />
      <StatCard label="Overdue" value={String(overdueTasks)} />
      <StatCard label="Completed" value={`${completionPercent}%`} />
    </div>
  );
}
