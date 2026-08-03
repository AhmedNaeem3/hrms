"use client";

import { useRouter } from "next/navigation";

import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { ProjectListItem } from "@/types/project";
import type { DataTableColumn } from "@/types/ui";

interface ProjectsTableProps {
  projects: ProjectListItem[];
}

export function ProjectsTable({ projects }: ProjectsTableProps) {
  const router = useRouter();

  const columns: DataTableColumn<ProjectListItem>[] = [
    {
      key: "name",
      header: "Project",
      render: (project) => (
        <div className="flex flex-col">
          <span className="font-medium text-ink">{project.name}</span>
          {project.description ? <span className="max-w-80 truncate text-caption text-steel">{project.description}</span> : null}
        </div>
      ),
    },
    { key: "owner", header: "Owner", render: (project) => project.ownerName ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (project) => (
        <StatusBadge label={project.status === "ACTIVE" ? "Active" : "Archived"} tone={project.status === "ACTIVE" ? "success" : "neutral"} />
      ),
    },
    { key: "members", header: "Members", render: (project) => String(project.memberCount) },
    { key: "tasks", header: "Open tasks", render: (project) => `${project.openTaskCount} / ${project.taskCount}` },
  ];

  return (
    <DataTable
      columns={columns}
      rows={projects}
      getRowKey={(project) => project.id}
      onRowClick={(project) => router.push(`/projects/${project.id}`)}
      emptyMessage="No projects yet."
    />
  );
}
