import type { Metadata } from "next";
import { Suspense } from "react";

import { DepartmentsManager } from "@/components/settings/DepartmentsManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessSettings } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Departments",
};

export default async function DepartmentsSettingsPage() {
  const { membership } = await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Departments" description="Manage the departments employees can be assigned to." />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <DepartmentsSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function DepartmentsSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data: departments } = await supabase
    .from("departments")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name");

  return <DepartmentsManager departments={departments ?? []} />;
}
