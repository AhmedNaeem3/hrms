import type { Metadata } from "next";
import { Suspense } from "react";

import { JobTitlesManager } from "@/components/settings/JobTitlesManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessSettings } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Job titles",
};

export default async function JobTitlesSettingsPage() {
  const { membership } = await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Job titles" description="Manage the job titles employees can be assigned to." />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <JobTitlesSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function JobTitlesSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data: jobTitles } = await supabase
    .from("job_titles")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name");

  return <JobTitlesManager jobTitles={jobTitles ?? []} />;
}
