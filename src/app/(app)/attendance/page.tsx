import type { Metadata } from "next";

import { MyAttendanceSection } from "@/components/attendance/MyAttendanceSection";
import { TeamAttendanceSection } from "@/components/attendance/TeamAttendanceSection";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canViewTeamAttendance } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Attendance",
};

export default async function AttendancePage() {
  const { membership } = await requireOrganizationMembership();

  const canViewTeam = canViewTeamAttendance(membership.role);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Attendance" description="Track clock-ins, clock-outs, and hours worked." />

      <section className="flex flex-col gap-4">
        <h2 className="text-heading-5 text-ink">My attendance</h2>
        <MyAttendanceSection />
      </section>

      {canViewTeam ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-heading-5 text-ink">
            {membership.role === "MANAGER" ? "Team attendance" : "Organization attendance"}
          </h2>
          <TeamAttendanceSection viewerRole={membership.role} />
        </section>
      ) : null}
    </div>
  );
}
