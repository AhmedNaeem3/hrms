import type { Metadata } from "next";
import Link from "next/link";

import { getOrganizationTimezone } from "@/actions/attendance";
import { FeedbackFeed } from "@/components/feedback/FeedbackFeed";
import { GiveFeedbackButton } from "@/components/feedback/GiveFeedbackButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Recognition Feed",
};

export default async function FeedbackPage() {
  const { membership } = await requireOrganizationMembership();
  const organizationTimezone = await getOrganizationTimezone(membership.organizationId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Recognition Feed"
        description="Public recognition and praise shared across your organization."
        actions={<GiveFeedbackButton />}
      />

      <div className="flex flex-wrap gap-4 text-body-sm">
        <Link href="/feedback/given" className="text-brand-green-dark hover:underline">
          Feedback I&apos;ve given
        </Link>
        <Link href="/feedback/received" className="text-brand-green-dark hover:underline">
          Feedback I&apos;ve received
        </Link>
      </div>

      <FeedbackFeed
        kind="recognition"
        organizationTimezone={organizationTimezone}
        showTypeFilter
        emptyTitle="No recognition yet"
        emptyDescription="Be the first to recognize a teammate."
      />
    </div>
  );
}
