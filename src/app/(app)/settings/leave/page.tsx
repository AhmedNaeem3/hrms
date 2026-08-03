import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LeaveTypesManager } from "@/components/settings/LeaveTypesManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canManageLeavePolicy } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Leave types",
};

export default async function LeaveSettingsPage() {
  const { membership } = await requirePermission(canManageLeavePolicy);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Leave types"
        description="Configure the leave types employees can request."
        actions={
          <Link href="/settings/leave/balances" className="text-body-sm text-brand-green-dark hover:underline">
            Manage balances →
          </Link>
        }
      />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <LeaveTypesSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function LeaveTypesSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();
  const { data: leaveTypes } = await supabase
    .from("leave_types")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name");

  return <LeaveTypesManager leaveTypes={leaveTypes ?? []} />;
}
