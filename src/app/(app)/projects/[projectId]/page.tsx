import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { listProjectMembersAction } from "@/actions/projects";
import { listTasksForProjectAction } from "@/actions/tasks";
import { ProjectBoardClient } from "@/components/projects/ProjectBoardClient";
import { ProjectBoardHeaderActions } from "@/components/projects/ProjectBoardHeaderActions";
import { ProjectBoardSummary } from "@/components/projects/ProjectBoardSummary";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { isAdminOrHr } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Project board",
};

export default async function ProjectBoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ task?: string }>;
}) {
  const { projectId } = await params;
  const { task: initialOpenTaskId } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<ProjectBoardSkeleton />}>
        <ProjectBoardSection projectId={projectId} initialOpenTaskId={initialOpenTaskId ?? null} />
      </Suspense>
    </div>
  );
}

function ProjectBoardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="card" />
      <LoadingSkeleton variant="table" rows={6} />
    </div>
  );
}

async function ProjectBoardSection({ projectId, initialOpenTaskId }: { projectId: string; initialOpenTaskId: string | null }) {
  const { membership } = await requireOrganizationMembership();

  const [result, membersResult] = await Promise.all([listTasksForProjectAction(projectId), listProjectMembersAction(projectId)]);
  if (!result.success || !result.data) {
    notFound();
  }

  const { project, statuses, tasks } = result.data;
  const members = membersResult.success ? (membersResult.data ?? []) : [];

  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description ?? undefined}
        actions={
          <ProjectBoardHeaderActions projectId={projectId} status={project.status} members={members} canManage={project.canManage} />
        }
      />

      <ProjectBoardSummary tasks={tasks} statuses={statuses} />

      <ProjectBoardClient
        projectId={projectId}
        initialData={{ project, statuses, tasks }}
        canDelete={isAdminOrHr(membership.role)}
        initialOpenTaskId={initialOpenTaskId}
      />
    </>
  );
}
