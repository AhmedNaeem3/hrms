import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listLeaveTypes } from "@/actions/leave";
import { LeaveBalancesManager } from "@/components/settings/LeaveBalancesManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canManageLeavePolicy } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Leave balances",
};

export default async function LeaveBalancesSettingsPage() {
  const { membership } = await requirePermission(canManageLeavePolicy);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Leave balances"
        description="Allocate and adjust employee leave balances."
        actions={
          <Link href="/settings/leave" className="text-body-sm text-brand-green-dark hover:underline">
            ← Leave types
          </Link>
        }
      />
      <Suspense fallback={<LoadingSkeleton variant="table" rows={6} />}>
        <LeaveBalancesSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function LeaveBalancesSection({ organizationId }: { organizationId: string }) {
  const leaveTypes = await listLeaveTypes(organizationId);
  return <LeaveBalancesManager leaveTypes={leaveTypes} />;
}
