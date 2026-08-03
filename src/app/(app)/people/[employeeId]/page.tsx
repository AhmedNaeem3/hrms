import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getOrganizationTimezone } from "@/actions/attendance";
import { getEmployeeDetail, getEmployeeLifecycleTimeline } from "@/actions/employees";
import { getLatestInvitationForEmployee } from "@/actions/invitations";
import { getEmployeeLeaveBalances, listLeaveRequests } from "@/actions/leave";
import { EmployeeInvitationPanel } from "@/components/people/EmployeeInvitationPanel";
import { EmployeeProfileActions } from "@/components/people/EmployeeProfileActions";
import { EmployeeProfileTabs } from "@/components/people/EmployeeProfileTabs";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import type { EmployeeProfilePageProps } from "@/types/employee";
import type { LeaveBalanceListItem, LeaveRequestListItem } from "@/types/leave";
import { maskEmployeeDetail, resolveEmployeeVisibility } from "@/utils/employee-visibility";

export const metadata: Metadata = {
  title: "Employee profile",
};

export default async function EmployeeProfilePage({ params }: EmployeeProfilePageProps) {
  const { employeeId } = await params;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<EmployeeProfileSkeleton />}>
        <EmployeeProfileSection employeeId={employeeId} />
      </Suspense>
    </div>
  );
}

function EmployeeProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/people" className="text-body-sm text-steel hover:text-ink">
        ← Back to People
      </Link>
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="card" />
    </div>
  );
}

async function EmployeeProfileSection({ employeeId }: { employeeId: string }) {
  const { user, membership } = await requireOrganizationMembership();

  const [detail, viewerEmployeeId, organizationTimezone] = await Promise.all([
    getEmployeeDetail(employeeId, membership.organizationId),
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);

  if (!detail) {
    notFound();
  }

  const visibility = resolveEmployeeVisibility(
    { role: membership.role, viewerEmployeeId },
    { id: detail.row.id, managerEmployeeId: detail.row.manager_employee_id },
  );
  const employee = maskEmployeeDetail(detail.row, detail.listItem, visibility);

  const currentYear = new Date().getFullYear();
  const [invitation, [leaveBalances, leaveRequestsResult], timeline] = await Promise.all([
    visibility.canEditEmployment ? getLatestInvitationForEmployee(employeeId, membership.organizationId) : null,
    visibility.canViewPrivate
      ? Promise.all([
          getEmployeeLeaveBalances(membership.organizationId, employeeId, currentYear),
          listLeaveRequests(membership.organizationId, { employeeIds: [employeeId] }, 1),
        ])
      : Promise.resolve<[LeaveBalanceListItem[], { items: LeaveRequestListItem[]; totalCount: number; pageSize: number }]>([
          [],
          { items: [], totalCount: 0, pageSize: 0 },
        ]),
    getEmployeeLifecycleTimeline(employeeId, membership.organizationId, employee.joinDate, {
      canViewPrivate: visibility.canViewPrivate,
      canViewRestricted: visibility.canViewRestricted,
    }),
  ]);

  return (
    <>
      <PageHeader
        title={`${employee.firstName} ${employee.lastName}`}
        description={employee.jobTitleName ?? undefined}
        breadcrumbs={
          <Link href="/people" className="text-body-sm text-steel hover:text-ink">
            ← Back to People
          </Link>
        }
        actions={<EmployeeProfileActions employee={employee} />}
      />

      {visibility.canEditEmployment ? (
        <EmployeeInvitationPanel
          employeeId={employee.id}
          hasUserAccount={employee.hasUserAccount}
          invitation={invitation}
          viewerRole={membership.role}
          workEmail={employee.workEmail}
          personalEmail={employee.personalEmail ?? null}
        />
      ) : null}

      <EmployeeProfileTabs
        employee={employee}
        leaveBalances={leaveBalances}
        leaveRequests={leaveRequestsResult.items}
        timeline={timeline}
        viewerEmployeeId={viewerEmployeeId}
        viewerRole={membership.role}
        organizationTimezone={organizationTimezone}
      />
    </>
  );
}
