import type { Metadata } from "next";
import { Suspense } from "react";

import { getOrganizationTimezone } from "@/actions/attendance";
import { AnnouncementComposerForm } from "@/components/announcements/AnnouncementComposerForm";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canManageAnnouncements } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "New announcement",
};

export default async function NewAnnouncementPage() {
  const { membership } = await requirePermission(canManageAnnouncements);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New announcement" description="Draft an update to share with your organization." />
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <NewAnnouncementFormSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function NewAnnouncementFormSection({ organizationId }: { organizationId: string }) {
  const organizationTimezone = await getOrganizationTimezone(organizationId);
  return <AnnouncementComposerForm mode="create" organizationTimezone={organizationTimezone} />;
}
