import type { Metadata } from "next";
import { Suspense } from "react";

import { CompanySettingsForm } from "@/components/settings/CompanySettingsForm";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessSettings } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Company settings",
};

export default async function CompanySettingsPage() {
  const { membership } = await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Company" description="Company profile, timezone, and working hours." />
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <CompanySettingsSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function CompanySettingsSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data: organization } = await supabase.from("organizations").select("*").eq("id", organizationId).single();

  if (!organization) {
    return null;
  }

  let logoUrl: string | null = null;
  if (organization.logo_path) {
    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(organization.logo_path);
    logoUrl = data.publicUrl;
  }

  return <CompanySettingsForm organization={organization} logoUrl={logoUrl} />;
}
