import type { Metadata } from "next";
import { Suspense } from "react";

import { listOnboardingTemplates } from "@/actions/onboarding";
import { OnboardingTemplatesManager } from "@/components/onboarding/OnboardingTemplatesManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canManageOnboardingTemplates } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Onboarding templates",
};

export default async function OnboardingSettingsPage() {
  const { membership } = await requirePermission(canManageOnboardingTemplates);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Onboarding templates"
        description="Build reusable onboarding checklists and assign them to new employees."
      />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <OnboardingTemplatesSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function OnboardingTemplatesSection({ organizationId }: { organizationId: string }) {
  const templates = await listOnboardingTemplates(organizationId);
  return <OnboardingTemplatesManager templates={templates} />;
}
