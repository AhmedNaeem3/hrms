import { BarChart3 } from "lucide-react";
import type { Metadata } from "next";

import { MyOnboardingTab } from "@/components/onboarding/MyOnboardingTab";
import { TeamOnboardingSection } from "@/components/onboarding/TeamOnboardingSection";
import { LinkButton } from "@/components/shared/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canViewTeamOnboarding } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Onboarding",
};

export default async function OnboardingPage() {
  const { membership } = await requireOrganizationMembership();

  const canViewTeam = canViewTeamOnboarding(membership.role);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Onboarding"
        description="Track onboarding tasks for new and existing employees."
        actions={
          canViewTeam ? (
            <LinkButton
              href="/onboarding/progress"
              icon={<BarChart3 aria-hidden="true" className="h-4 w-4" />}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
            >
              View onboarding progress
            </LinkButton>
          ) : undefined
        }
      />

      <MyOnboardingTab viewerRole={membership.role} />

      {canViewTeam ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-heading-5 text-ink">
            {membership.role === "MANAGER" ? "Team onboarding" : "Organization onboarding"}
          </h2>
          <TeamOnboardingSection viewerRole={membership.role} />
        </section>
      ) : null}
    </div>
  );
}
