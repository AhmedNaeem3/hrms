import type { Metadata } from "next";
import Link from "next/link";

import { OnboardingProjectsProgress } from "@/components/onboarding/OnboardingProjectsProgress";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewTeamOnboarding } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Onboarding progress",
};

export default async function OnboardingProgressPage() {
  const { membership } = await requirePermission(canViewTeamOnboarding);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Onboarding progress"
        description="Every onboarding project in progress, grouped by template, with completion by employee."
        breadcrumbs={
          <Link href="/onboarding" className="text-body-sm text-steel hover:text-ink">
            ← Back to Onboarding
          </Link>
        }
      />
      <OnboardingProjectsProgress viewerRole={membership.role} />
    </div>
  );
}
