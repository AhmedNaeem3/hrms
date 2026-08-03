import { UserCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getEmployeeDashboardAction } from "@/actions/dashboard";
import { getEmployeeDetail } from "@/actions/employees";
import { MyProfile } from "@/components/profile/MyProfile";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import type { WeekdayNumber } from "@/enums";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ManagerInfo, OrganizationInfo } from "@/types/profile";
import { maskEmployeeDetail, resolveEmployeeVisibility } from "@/utils/employee-visibility";

export const metadata: Metadata = {
  title: "My profile",
};

function NoEmployeeRecord({ title, description }: { title: string; description: string }) {
  return (
    <EmptyState
      icon={UserCircle}
      title={title}
      description={description}
      action={
        <Link
          href="/dashboard"
          className="flex h-10 items-center rounded-sm border border-hairline-strong px-4 text-button-md text-ink hover:bg-surface"
        >
          Go to dashboard
        </Link>
      }
    />
  );
}

export default async function ProfilePage() {
  const { user, membership } = await requireOrganizationMembership();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My profile" description="Your personal information and organization details." />
      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <ProfileSection userId={user.id} organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function ProfileSection({ userId, organizationId }: { userId: string; organizationId: string }) {
  const { membership } = await requireOrganizationMembership();
  const employeeId = await getCurrentEmployeeId(organizationId, userId);

  if (!employeeId) {
    return (
      <NoEmployeeRecord
        title="No employee record linked"
        description="Your account isn't linked to an employee record yet. Contact your administrator if this seems wrong."
      />
    );
  }

  const supabase = await createSupabaseServerClient();

  const [detail, organizationRow, dashboard] = await Promise.all([
    getEmployeeDetail(employeeId, organizationId),
    supabase
      .from("organizations")
      .select("name, logo_path, website, email, country_code, timezone, working_days")
      .eq("id", organizationId)
      .single(),
    getEmployeeDashboardAction(),
  ]);

  if (!detail) {
    return <NoEmployeeRecord title="Employee record not found" description="Contact your administrator if this seems wrong." />;
  }

  const visibility = resolveEmployeeVisibility(
    { role: membership.role, viewerEmployeeId: employeeId },
    { id: detail.row.id, managerEmployeeId: detail.row.manager_employee_id },
  );
  const employee = maskEmployeeDetail(detail.row, detail.listItem, visibility);

  const org = organizationRow.data;
  const organization: OrganizationInfo = {
    name: org?.name ?? membership.organizationName,
    logoUrl: org?.logo_path ? supabase.storage.from(STORAGE_BUCKET).getPublicUrl(org.logo_path).data.publicUrl : null,
    website: org?.website ?? null,
    email: org?.email ?? null,
    countryCode: org?.country_code ?? null,
    timezone: org?.timezone ?? "UTC",
    workingDays: (org?.working_days as WeekdayNumber[] | undefined) ?? [1, 2, 3, 4, 5],
  };

  let manager: ManagerInfo | null = null;
  if (detail.row.manager_employee_id) {
    const managerDetail = await getEmployeeDetail(detail.row.manager_employee_id, organizationId);
    if (managerDetail) {
      manager = {
        id: managerDetail.row.id,
        name: `${managerDetail.row.first_name} ${managerDetail.row.last_name}`,
        avatarUrl: managerDetail.listItem.avatarUrl,
        jobTitleName: managerDetail.listItem.jobTitleName,
      };
    }
  }

  const leaveDaysAvailable = dashboard.leaveBalances.reduce((sum, balance) => sum + balance.availableDays, 0);

  return (
    <MyProfile
      employee={employee}
      organization={organization}
      manager={manager}
      stats={{
        leaveDaysAvailable,
        pendingLeaveRequestsCount: dashboard.pendingRequestsCount,
        incompleteOnboardingTasksCount: dashboard.onboardingTasks.length,
      }}
    />
  );
}
