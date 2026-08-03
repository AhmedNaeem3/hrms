import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { getProjectAction, listProjectMembersAction, listProjectStatusesAction } from "@/actions/projects";
import { ProjectDetailsForm } from "@/components/projects/ProjectDetailsForm";
import { ProjectMembersManager } from "@/components/projects/ProjectMembersManager";
import { ProjectStatusManager } from "@/components/projects/ProjectStatusManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Project settings",
};

export default async function ProjectSettingsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<ProjectSettingsSkeleton />}>
        <ProjectSettingsSection projectId={projectId} />
      </Suspense>
    </div>
  );
}

function ProjectSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="card" />
      <LoadingSkeleton variant="card" />
    </div>
  );
}

async function ProjectSettingsSection({ projectId }: { projectId: string }) {
  await requireOrganizationMembership();

  const projectResult = await getProjectAction(projectId);
  if (!projectResult.success || !projectResult.data) {
    notFound();
  }
  if (!projectResult.data.canManage) {
    redirect("/unauthorized");
  }

  const [statusesResult, membersResult] = await Promise.all([
    listProjectStatusesAction(projectId),
    listProjectMembersAction(projectId),
  ]);

  return (
    <>
      <PageHeader title={`${projectResult.data.name} settings`} description="Manage project details, status columns, and members." />

      <ProjectDetailsForm project={projectResult.data} />
      <ProjectStatusManager projectId={projectId} initialStatuses={statusesResult.success ? (statusesResult.data ?? []) : []} />
      <ProjectMembersManager projectId={projectId} initialMembers={membersResult.success ? (membersResult.data ?? []) : []} />
    </>
  );
}
