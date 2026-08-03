import type { Metadata } from "next";
import Link from "next/link";

import { getOrganizationTimezone } from "@/actions/attendance";
import { FeedbackFeed } from "@/components/feedback/FeedbackFeed";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Feedback received",
};

export default async function FeedbackReceivedPage() {
  const { membership } = await requireOrganizationMembership();
  const organizationTimezone = await getOrganizationTimezone(membership.organizationId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Feedback I've received"
        description="Recognition and feedback shared with you."
        breadcrumbs={
          <Link href="/feedback" className="text-body-sm text-steel hover:text-ink">
            ← Back to Feedback
          </Link>
        }
      />
      <FeedbackFeed
        kind="received"
        organizationTimezone={organizationTimezone}
        emptyTitle="No feedback yet"
        emptyDescription="Feedback addressed to you will show up here."
      />
    </div>
  );
}
