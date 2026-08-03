import type { Metadata } from "next";
import Link from "next/link";

import { LeaveBalanceReport } from "@/components/reports/LeaveBalanceReport";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewReports } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Leave balance report",
};

export default async function LeaveBalanceReportPage() {
  await requirePermission(canViewReports);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Leave balance report"
        description="Allocated, used, pending, and available leave by employee."
        breadcrumbs={
          <Link href="/reports" className="text-body-sm text-steel hover:text-ink">
            ← Back to Reports
          </Link>
        }
      />
      <LeaveBalanceReport />
    </div>
  );
}
