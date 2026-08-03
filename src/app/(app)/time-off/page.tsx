import type { Metadata } from "next";

import { LeaveApprovalQueue } from "@/components/leave/LeaveApprovalQueue";
import { LeaveRequestDetailDialogHost } from "@/components/leave/LeaveRequestDetailDialogHost";
import { MyLeaveBalances } from "@/components/leave/MyLeaveBalances";
import { MyLeaveRequestsTable } from "@/components/leave/MyLeaveRequestsTable";
import { NewLeaveRequestButton } from "@/components/leave/NewLeaveRequestButton";
import { WhoIsOut } from "@/components/leave/WhoIsOut";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canManageLeave } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Time Off",
};

export default async function TimeOffPage() {
  const { membership } = await requireOrganizationMembership();
  const canApprove = canManageLeave(membership.role);

  return (
    <div className="flex flex-col gap-8">
      <LeaveRequestDetailDialogHost />

      <PageHeader
        title="Time Off"
        description="Review and request paid and unpaid leave."
        actions={<NewLeaveRequestButton />}
      />

      <section className="flex flex-col gap-4">
        <h2 className="text-heading-5 text-ink">My balances</h2>
        <MyLeaveBalances />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading-5 text-ink">My requests</h2>
        <MyLeaveRequestsTable />
      </section>

      {canApprove ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-heading-5 text-ink">Approval queue</h2>
          <LeaveApprovalQueue viewerRole={membership.role} />
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-heading-5 text-ink">Who&apos;s out</h2>
        <WhoIsOut />
      </section>
    </div>
  );
}
