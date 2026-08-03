import type { Metadata } from "next";
import { Suspense } from "react";

import { getGettingStartedStatus } from "@/actions/organization";
import { GettingStartedChecklist } from "@/components/getting-started/GettingStartedChecklist";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canAccessSettings } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Getting started",
};

export default async function GettingStartedPage() {
  const { membership } = await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Getting started"
        description="A few steps to finish setting up your workspace."
      />

      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <GettingStartedSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function GettingStartedSection({ organizationId }: { organizationId: string }) {
  const status = await getGettingStartedStatus(organizationId);
  return <GettingStartedChecklist status={status} />;
}
