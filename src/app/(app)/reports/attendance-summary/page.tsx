import type { Metadata } from "next";
import Link from "next/link";

import { AttendanceSummaryReport } from "@/components/reports/AttendanceSummaryReport";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewReports } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Attendance summary report",
};

export default async function AttendanceSummaryReportPage() {
  await requirePermission(canViewReports);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Attendance summary report"
        description="Days present and total hours by employee over a date range."
        breadcrumbs={
          <Link href="/reports" className="text-body-sm text-steel hover:text-ink">
            ← Back to Reports
          </Link>
        }
      />
      <AttendanceSummaryReport />
    </div>
  );
}
