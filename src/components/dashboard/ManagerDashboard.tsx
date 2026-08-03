import { CalendarClock, CheckSquare, Users } from "lucide-react";
import Link from "next/link";

import { RecentAnnouncementsWidget } from "@/components/announcements/RecentAnnouncementsWidget";
import { StatCard } from "@/components/shared/StatCard";
import type { ManagerDashboardProps } from "@/types/dashboard";

import { TeamAttendanceDoughnut } from "./TeamAttendanceDoughnut";
import { UpcomingBirthdaysWidget } from "./UpcomingBirthdaysWidget";

export function ManagerDashboard({ data }: ManagerDashboardProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Direct reports" value={data.directReportCount} icon={Users} href="/people" />
        <StatCard label="Pending leave approvals" value={data.pendingApprovalsCount} icon={CalendarClock} href="/time-off" />
        <StatCard label="Team members out today" value={data.teamMembersOutCount} icon={Users} href="/time-off" />

        <Link
          href="/attendance"
          className="flex h-full items-center rounded-lg border border-hairline bg-canvas p-6 transition-colors hover:border-hairline-strong"
        >
          <TeamAttendanceDoughnut clockedInToday={data.teamAttendance.clockedInToday} teamSize={data.teamAttendance.teamSize} />
        </Link>

        <StatCard
          label="Incomplete onboarding tasks"
          value={data.incompleteOnboardingCount}
          icon={CheckSquare}
          href="/onboarding"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentAnnouncementsWidget announcements={data.recentAnnouncements} organizationTimezone={data.organizationTimezone} />
        <UpcomingBirthdaysWidget entries={data.upcomingBirthdays} />
      </div>
    </div>
  );
}
