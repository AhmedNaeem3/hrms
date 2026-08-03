import type { Metadata } from "next";
import Link from "next/link";

import { HeadcountReport } from "@/components/reports/HeadcountReport";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewReports } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Headcount report",
};

export default async function HeadcountReportPage() {
  await requirePermission(canViewReports);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Headcount report"
        description="Active employees by department, location, and join date."
        breadcrumbs={
          <Link href="/reports" className="text-body-sm text-steel hover:text-ink">
            ← Back to Reports
          </Link>
        }
      />
      <HeadcountReport />
    </div>
  );
}
