import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getAnnouncementDetail } from "@/actions/announcements";
import { getOrganizationTimezone } from "@/actions/attendance";
import { AnnouncementDetailView } from "@/components/announcements/AnnouncementDetailView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canManageAnnouncements } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Announcement",
};

export default async function AnnouncementDetailPage({
  params,
}: {
  params: Promise<{ announcementId: string }>;
}) {
  const { announcementId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/announcements" className="text-body-sm text-steel hover:text-ink">
        ← Back to Announcements
      </Link>
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <AnnouncementDetailSection announcementId={announcementId} />
      </Suspense>
    </div>
  );
}

async function AnnouncementDetailSection({ announcementId }: { announcementId: string }) {
  const { membership } = await requireOrganizationMembership();

  const [detail, organizationTimezone] = await Promise.all([
    getAnnouncementDetail(membership.organizationId, announcementId, canManageAnnouncements(membership.role)),
    getOrganizationTimezone(membership.organizationId),
  ]);

  if (!detail) {
    notFound();
  }

  return <AnnouncementDetailView announcement={detail} organizationTimezone={organizationTimezone} />;
}
