import type { Metadata } from "next";
import Link from "next/link";

import { FeedbackAnalyticsCharts } from "@/components/reports/FeedbackAnalyticsCharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewFeedbackAnalytics } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Feedback analytics",
};

export default async function FeedbackAnalyticsReportPage() {
  await requirePermission(canViewFeedbackAnalytics);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Feedback analytics"
        description="Aggregate feedback and recognition trends across your organization. Individual constructive feedback content is never shown here."
        breadcrumbs={
          <Link href="/reports" className="text-body-sm text-steel hover:text-ink">
            ← Back to Reports
          </Link>
        }
      />
      <FeedbackAnalyticsCharts />
    </div>
  );
}
