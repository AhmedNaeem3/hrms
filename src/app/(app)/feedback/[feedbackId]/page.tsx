import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getOrganizationTimezone } from "@/actions/attendance";
import { getFeedbackEntryDetail } from "@/actions/feedback";
import { FeedbackDetailView } from "@/components/feedback/FeedbackDetailView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Feedback",
};

export default async function FeedbackDetailPage({
  params,
}: {
  params: Promise<{ feedbackId: string }>;
}) {
  const { feedbackId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/feedback" className="text-body-sm text-steel hover:text-ink">
        ← Back to Feedback
      </Link>
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <FeedbackDetailSection feedbackId={feedbackId} />
      </Suspense>
    </div>
  );
}

async function FeedbackDetailSection({ feedbackId }: { feedbackId: string }) {
  const { user, membership } = await requireOrganizationMembership();

  const [viewerEmployeeId, organizationTimezone] = await Promise.all([
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);

  const detail = await getFeedbackEntryDetail(membership.organizationId, feedbackId, {
    employeeId: viewerEmployeeId,
    role: membership.role,
    userId: user.id,
  });

  if (!detail) {
    notFound();
  }

  return <FeedbackDetailView entry={detail} organizationTimezone={organizationTimezone} />;
}
