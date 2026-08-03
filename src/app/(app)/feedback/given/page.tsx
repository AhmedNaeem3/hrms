import type { Metadata } from "next";
import Link from "next/link";

import { getOrganizationTimezone } from "@/actions/attendance";
import { FeedbackFeed } from "@/components/feedback/FeedbackFeed";
import { GiveFeedbackButton } from "@/components/feedback/GiveFeedbackButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Feedback given",
};

export default async function FeedbackGivenPage() {
  const { membership } = await requireOrganizationMembership();
  const organizationTimezone = await getOrganizationTimezone(membership.organizationId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Feedback I've given"
        description="Recognition and feedback you've shared with teammates."
        breadcrumbs={
          <Link href="/feedback" className="text-body-sm text-steel hover:text-ink">
            ← Back to Feedback
          </Link>
        }
        actions={<GiveFeedbackButton />}
      />
      <FeedbackFeed
        kind="given"
        organizationTimezone={organizationTimezone}
        emptyTitle="You haven't given any feedback yet"
        emptyDescription="Recognize a teammate to get started."
      />
    </div>
  );
}
