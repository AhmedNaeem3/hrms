import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getAnnouncementDetail } from "@/actions/announcements";
import { getOrganizationTimezone } from "@/actions/attendance";
import { AnnouncementComposerForm } from "@/components/announcements/AnnouncementComposerForm";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canManageAnnouncements } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Edit announcement",
};

export default async function EditAnnouncementPage({
  params,
}: {
  params: Promise<{ announcementId: string }>;
}) {
  const { announcementId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit announcement" description="Update the announcement's content or audience." />
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <EditAnnouncementFormSection announcementId={announcementId} />
      </Suspense>
    </div>
  );
}

async function EditAnnouncementFormSection({ announcementId }: { announcementId: string }) {
  const { membership } = await requirePermission(canManageAnnouncements);

  const [detail, organizationTimezone] = await Promise.all([
    getAnnouncementDetail(membership.organizationId, announcementId, true),
    getOrganizationTimezone(membership.organizationId),
  ]);

  if (!detail) {
    redirect("/announcements");
  }

  if (detail.status === "ARCHIVED") {
    redirect(`/announcements/${announcementId}`);
  }

  return <AnnouncementComposerForm mode="edit" announcement={detail} organizationTimezone={organizationTimezone} />;
}
