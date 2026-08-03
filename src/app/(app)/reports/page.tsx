import { CalendarClock, Clock, HeartHandshake, Users2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LinkPendingIcon } from "@/components/shared/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canViewFeedbackAnalytics, canViewReports } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Reports",
};

const reportSections = [
  {
    href: "/reports/headcount",
    icon: Users2,
    title: "Headcount",
    description: "Active employees by department, location, and join date.",
  },
  {
    href: "/reports/leave-balances",
    icon: CalendarClock,
    title: "Leave balances",
    description: "Allocated, used, pending, and available leave by employee.",
  },
  {
    href: "/reports/attendance-summary",
    icon: Clock,
    title: "Attendance summary",
    description: "Days present and total hours by employee over a date range.",
  },
];

const feedbackReportSection = {
  href: "/reports/feedback",
  icon: HeartHandshake,
  title: "Feedback analytics",
  description: "Aggregate recognition and feedback trends (Admin/HR only).",
};

export default async function ReportsPage() {
  const { membership } = await requirePermission(canViewReports);

  const visibleSections = canViewFeedbackAnalytics(membership.role)
    ? [...reportSections, feedbackReportSection]
    : reportSections;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reports" description="Headcount, leave, and attendance reporting." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleSections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="flex flex-col gap-2 rounded-lg border border-hairline bg-canvas p-5 transition-colors hover:bg-surface"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-soft text-steel">
              <LinkPendingIcon icon={<section.icon aria-hidden="true" className="h-4 w-4" />} />
            </span>
            <span className="text-heading-5 text-ink">{section.title}</span>
            <span className="text-body-sm text-steel">{section.description}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
