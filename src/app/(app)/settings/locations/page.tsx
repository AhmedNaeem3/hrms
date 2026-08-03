import type { Metadata } from "next";
import { Suspense } from "react";

import { LocationsManager } from "@/components/settings/LocationsManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessSettings } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Locations",
};

export default async function LocationsSettingsPage() {
  const { membership } = await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Locations" description="Manage your organization's office and work locations." />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <LocationsSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function LocationsSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data: locations } = await supabase
    .from("locations")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name");

  return <LocationsManager locations={locations ?? []} />;
}
