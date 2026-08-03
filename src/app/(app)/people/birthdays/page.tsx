import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getUpcomingBirthdays } from "@/actions/employees";
import { BirthdaysDirectory } from "@/components/people/BirthdaysDirectory";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Birthdays",
};

export default async function BirthdaysPage() {
  const { membership } = await requireOrganizationMembership();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Birthdays"
        description="Upcoming birthdays across your organization."
        breadcrumbs={
          <Link href="/people" className="text-body-sm text-steel hover:text-ink">
            ← Back to People
          </Link>
        }
      />

      <Suspense fallback={<LoadingSkeleton variant="list" rows={6} />}>
        <BirthdaysSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function BirthdaysSection({ organizationId }: { organizationId: string }) {
  const entries = await getUpcomingBirthdays(organizationId);
  return <BirthdaysDirectory entries={entries} />;
}
