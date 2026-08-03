import { Briefcase, Building2, CalendarClock, ClipboardList, HeartHandshake, MapPin, Users2 } from "lucide-react";
import Link from "next/link";

import { LinkPendingIcon } from "@/components/shared/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { canAccessSettings } from "@/utils/permissions";

const settingsSections = [
  {
    href: "/settings/company",
    icon: Building2,
    title: "Company",
    description: "Name, logo, contact details, timezone, and working hours.",
  },
  {
    href: "/settings/departments",
    icon: Users2,
    title: "Departments",
    description: "Manage the departments employees can be assigned to.",
  },
  {
    href: "/settings/job-titles",
    icon: Briefcase,
    title: "Job titles",
    description: "Manage the job titles employees can be assigned to.",
  },
  {
    href: "/settings/locations",
    icon: MapPin,
    title: "Locations",
    description: "Manage your organization's office and work locations.",
  },
  {
    href: "/settings/leave",
    icon: CalendarClock,
    title: "Leave",
    description: "Configure leave types and manage employee balances.",
  },
  {
    href: "/settings/onboarding",
    icon: ClipboardList,
    title: "Onboarding",
    description: "Build onboarding templates and their tasks.",
  },
  {
    href: "/settings/feedback-tags",
    icon: HeartHandshake,
    title: "Feedback tags",
    description: "Manage the category tags employees can attach to feedback.",
  },
];

export default async function SettingsPage() {
  await requirePermission(canAccessSettings);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Manage company, departments, and reference data." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {settingsSections.map((section) => (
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
