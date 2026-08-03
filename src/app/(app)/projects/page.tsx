import type { Metadata } from "next";
import { Suspense } from "react";

import { listProjectsAction } from "@/actions/projects";
import { NewProjectTrigger } from "@/components/projects/NewProjectTrigger";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canManageProjects } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function ProjectsPage() {
  const { membership } = await requireOrganizationMembership();
  const canManage = canManageProjects(membership.role);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Projects"
        description="Track work across projects and see who's assigned to what."
        actions={canManage ? <NewProjectTrigger /> : null}
      />

      <Suspense fallback={<LoadingSkeleton variant="table" rows={6} />}>
        <ProjectsTableSection />
      </Suspense>
    </div>
  );
}

async function ProjectsTableSection() {
  const result = await listProjectsAction();

  return result.success ? <ProjectsTable projects={result.data ?? []} /> : <ErrorState description={result.message} />;
}
