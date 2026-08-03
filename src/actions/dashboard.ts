"use server";

import { getRecentAnnouncements } from "@/actions/announcements";
import { getOrganizationTimezone, getMyOpenAttendanceEntry } from "@/actions/attendance";
import { getUpcomingBirthdays } from "@/actions/employees";
import { getDirectReportEmployeeIds, getEmployeeLeaveBalances, getWhoIsOut, listLeaveRequests } from "@/actions/leave";
import { listEmployeeOnboardingTasksAction } from "@/actions/onboarding";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AdminHrDashboardData,
  EmployeeDashboardData,
  HeadcountByDepartmentItem,
  HeadcountByLocationItem,
  ManagerDashboardData,
} from "@/types/dashboard";
import { todayInTimezone } from "@/utils/format-datetime";
import { canManageEmployees } from "@/utils/permissions";


export async function getEmployeeDashboardAction(): Promise<EmployeeDashboardData> {
  const { user, membership } = await requireOrganizationMembership();

  const currentYear = new Date().getFullYear();
  const now = new Date();

  const [employeeId, timezone] = await Promise.all([
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);
  const today = todayInTimezone(timezone);

  const [openAttendanceEntry, leaveBalances, pendingResult, upcomingResult, onboardingResult, whoIsOut, recentAnnouncements, upcomingBirthdays] =
    await Promise.all([
      employeeId ? getMyOpenAttendanceEntry(membership.organizationId, employeeId) : Promise.resolve(null),
      employeeId ? getEmployeeLeaveBalances(membership.organizationId, employeeId, currentYear) : Promise.resolve([]),
      employeeId
        ? listLeaveRequests(membership.organizationId, { employeeIds: [employeeId], status: ["PENDING"] }, 1)
        : Promise.resolve({ items: [], totalCount: 0, pageSize: 0 }),
      employeeId
        ? listLeaveRequests(membership.organizationId, { employeeIds: [employeeId], status: ["APPROVED"], startDateFrom: today }, 1)
        : Promise.resolve({ items: [], totalCount: 0, pageSize: 0 }),
      employeeId ? listEmployeeOnboardingTasksAction(employeeId) : Promise.resolve({ success: true as const, data: [] }),
      getWhoIsOut(membership.organizationId, now.getFullYear(), now.getMonth() + 1),
      getRecentAnnouncements(membership.organizationId),
      getUpcomingBirthdays(membership.organizationId),
    ]);

  const onboardingTasks = (onboardingResult.success && onboardingResult.data ? onboardingResult.data : [])
    .filter((task) => task.status !== "COMPLETED" && task.status !== "SKIPPED")
    .slice(0, 5);

  return {
    organizationTimezone: timezone,
    openAttendanceEntry,
    leaveBalances,
    pendingRequestsCount: pendingResult.totalCount,
    upcomingApprovedLeave: upcomingResult.items.slice(0, 5),
    onboardingTasks,
    whoIsOut,
    recentAnnouncements,
    upcomingBirthdays: upcomingBirthdays.slice(0, 5),
  };
}


export async function getManagerDashboardAction(): Promise<ManagerDashboardData> {
  const { user, membership } = await requireOrganizationMembership();

  const [viewerEmployeeId, timezone] = await Promise.all([
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);
  const directReportIds = viewerEmployeeId
    ? await getDirectReportEmployeeIds(membership.organizationId, viewerEmployeeId)
    : [];

  if (directReportIds.length === 0) {
    return {
      organizationTimezone: timezone,
      directReportCount: 0,
      pendingApprovalsCount: 0,
      teamMembersOutCount: 0,
      teamAttendance: { clockedInToday: 0, teamSize: 0 },
      incompleteOnboardingCount: 0,
      recentAnnouncements: await getRecentAnnouncements(membership.organizationId),
      upcomingBirthdays: (await getUpcomingBirthdays(membership.organizationId)).slice(0, 5),
    };
  }

  const supabase = await createSupabaseServerClient();
  const today = todayInTimezone(timezone);

  const [pendingApprovals, membersOut, clockedInToday, incompleteOnboarding, recentAnnouncements, upcomingBirthdays] = await Promise.all([
    supabase
      .from("leave_requests")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .in("employee_id", directReportIds)
      .eq("status", "PENDING"),
    supabase
      .from("leave_requests")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .in("employee_id", directReportIds)
      .eq("status", "APPROVED")
      .lte("start_date", today)
      .gte("end_date", today),
    supabase
      .from("attendance_entries")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .in("employee_id", directReportIds)
      .eq("attendance_date", today),
    supabase
      .from("employee_onboarding_tasks")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .in("employee_id", directReportIds)
      .not("status", "in", "(COMPLETED,SKIPPED)"),
    getRecentAnnouncements(membership.organizationId),
    getUpcomingBirthdays(membership.organizationId),
  ]);

  return {
    organizationTimezone: timezone,
    directReportCount: directReportIds.length,
    pendingApprovalsCount: pendingApprovals.count ?? 0,
    teamMembersOutCount: membersOut.count ?? 0,
    teamAttendance: { clockedInToday: clockedInToday.count ?? 0, teamSize: directReportIds.length },
    incompleteOnboardingCount: incompleteOnboarding.count ?? 0,
    recentAnnouncements,
    upcomingBirthdays: upcomingBirthdays.slice(0, 5),
  };
}


export async function getAdminHrDashboardAction(): Promise<AdminHrDashboardData> {
  const { membership } = await requirePermission(canManageEmployees);

  const supabase = await createSupabaseServerClient();
  const timezone = await getOrganizationTimezone(membership.organizationId);
  const today = todayInTimezone(timezone);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [
    activeCount,
    newHires,
    employeesOut,
    pendingLeave,
    incompleteOnboarding,
    byDepartment,
    byLocation,
    recentAnnouncements,
    upcomingBirthdays,
  ] = await Promise.all([
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .is("deleted_at", null)
      .eq("employment_status", "ACTIVE"),
    supabase
      .from("employees")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .is("deleted_at", null)
      .gte("join_date", monthStart),
    supabase
      .from("leave_requests")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .eq("status", "APPROVED")
      .lte("start_date", today)
      .gte("end_date", today),
    supabase
      .from("leave_requests")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .eq("status", "PENDING"),
    supabase
      .from("employee_onboarding_tasks")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .not("status", "in", "(COMPLETED,SKIPPED)"),
    supabase.rpc("fn_headcount_by_department", { p_organization_id: membership.organizationId }),
    supabase.rpc("fn_headcount_by_location", { p_organization_id: membership.organizationId }),
    getRecentAnnouncements(membership.organizationId),
    getUpcomingBirthdays(membership.organizationId),
  ]);

  const headcountByDepartment: HeadcountByDepartmentItem[] = (byDepartment.data ?? []).map((row) => ({
    departmentId: row.department_id,
    departmentName: row.department_name,
    employeeCount: Number(row.employee_count),
  }));

  const headcountByLocation: HeadcountByLocationItem[] = (byLocation.data ?? []).map((row) => ({
    locationId: row.location_id,
    locationName: row.location_name,
    employeeCount: Number(row.employee_count),
  }));

  return {
    organizationTimezone: timezone,
    activeEmployeeCount: activeCount.count ?? 0,
    newHiresThisMonth: newHires.count ?? 0,
    employeesOutCount: employeesOut.count ?? 0,
    pendingLeaveRequestsCount: pendingLeave.count ?? 0,
    incompleteOnboardingCount: incompleteOnboarding.count ?? 0,
    headcountByDepartment,
    headcountByLocation,
    recentAnnouncements,
    upcomingBirthdays: upcomingBirthdays.slice(0, 5),
  };
}
