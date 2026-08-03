"use server";

import { listEmployees, listEmployeesForExport } from "@/actions/employees";
import { getDirectReportEmployeeIds, listLeaveBalances, listLeaveBalancesForExport } from "@/actions/leave";
import { ATTENDANCE_PAGE_SIZE } from "@/constants";
import type { OrganizationRole } from "@/enums";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { EmployeeListItem } from "@/types/employee";
import type { LeaveBalanceListItem } from "@/types/leave";
import type { AttendanceSummaryRow } from "@/types/report";
import { canViewReports } from "@/utils/permissions";
import {
  attendanceSummaryReportFiltersSchema,
  headcountReportFiltersSchema,
  leaveBalanceReportFiltersSchema,
  type AttendanceSummaryReportFiltersInput,
  type HeadcountReportFiltersInput,
  type LeaveBalanceReportFiltersInput,
} from "@/utils/validations";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function resolveReportEmployeeIds(
  organizationId: string,
  role: OrganizationRole,
  userId: string,
  filters: { departmentId?: string; locationId?: string },
): Promise<string[] | undefined> {
  const supabase = await createSupabaseServerClient();

  let baseIds: string[] | undefined;

  if (role === "MANAGER") {
    const viewerEmployeeId = await getCurrentEmployeeId(organizationId, userId);
    baseIds = viewerEmployeeId ? await getDirectReportEmployeeIds(organizationId, viewerEmployeeId) : [];
    if (baseIds.length === 0) return [];
  }

  if (!filters.departmentId && !filters.locationId) {
    return baseIds;
  }

  let query = supabase.from("employees").select("id").eq("organization_id", organizationId).is("deleted_at", null);
  if (baseIds) query = query.in("id", baseIds);
  if (filters.departmentId) query = query.eq("department_id", filters.departmentId);
  if (filters.locationId) query = query.eq("location_id", filters.locationId);

  const { data } = await query.overrideTypes<{ id: string }[], { merge: false }>();
  return (data ?? []).map((row) => row.id);
}


export async function listHeadcountReportAction(
  filters: HeadcountReportFiltersInput,
  page: number,
): Promise<ActionResult<{ items: EmployeeListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = headcountReportFiltersSchema.safeParse(filters);
  if (!parsed.success) {
    return { success: false, message: "Invalid filters." };
  }

  try {
    const managerId = membership.role === "MANAGER" ? await getCurrentEmployeeId(membership.organizationId, user.id) : undefined;
    const data = await listEmployees(
      membership.organizationId,
      {
        departmentId: parsed.data.departmentId,
        locationId: parsed.data.locationId,
        joinDateFrom: parsed.data.joinDateFrom,
        joinDateTo: parsed.data.joinDateTo,
        managerId: managerId ?? undefined,
        status: "ACTIVE",
      },
      page,
    );
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load the headcount report. Please try again." };
  }
}

export async function listHeadcountReportForExport(filters: HeadcountReportFiltersInput): Promise<EmployeeListItem[]> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = headcountReportFiltersSchema.safeParse(filters);
  if (!parsed.success) return [];

  const managerId = membership.role === "MANAGER" ? await getCurrentEmployeeId(membership.organizationId, user.id) : undefined;

  return listEmployeesForExport(membership.organizationId, {
    departmentId: parsed.data.departmentId,
    locationId: parsed.data.locationId,
    joinDateFrom: parsed.data.joinDateFrom,
    joinDateTo: parsed.data.joinDateTo,
    managerId: managerId ?? undefined,
    status: "ACTIVE",
  });
}


export async function listLeaveBalanceReportAction(
  filters: LeaveBalanceReportFiltersInput,
  page: number,
): Promise<ActionResult<{ items: LeaveBalanceListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = leaveBalanceReportFiltersSchema.safeParse(filters);
  if (!parsed.success) {
    return { success: false, message: "Invalid filters." };
  }

  try {
    const employeeIds = await resolveReportEmployeeIds(membership.organizationId, membership.role, user.id, parsed.data);
    const data = await listLeaveBalances(membership.organizationId, { employeeIds, year: parsed.data.year }, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load the leave balance report. Please try again." };
  }
}

export async function listLeaveBalanceReportForExport(
  filters: LeaveBalanceReportFiltersInput,
): Promise<LeaveBalanceListItem[]> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = leaveBalanceReportFiltersSchema.safeParse(filters);
  if (!parsed.success) return [];

  const employeeIds = await resolveReportEmployeeIds(membership.organizationId, membership.role, user.id, parsed.data);
  return listLeaveBalancesForExport(membership.organizationId, { employeeIds, year: parsed.data.year });
}


async function buildAttendanceSummaryRows(
  supabase: SupabaseServerClient,
  organizationId: string,
  filters: AttendanceSummaryReportFiltersInput,
  employeeIds: string[] | undefined,
): Promise<AttendanceSummaryRow[]> {
  const { data, error } = await supabase.rpc("fn_attendance_summary", {
    p_organization_id: organizationId,
    p_date_from: filters.dateFrom,
    p_date_to: filters.dateTo,
    p_employee_ids: employeeIds ?? null,
  });

  if (error || !data) {
    throw new Error("Could not load the attendance summary.");
  }

  if (data.length === 0) return [];

  const ids = data.map((row) => row.employee_id);
  const { data: employeeRows } = await supabase
    .from("employees")
    .select("id, first_name, last_name, department_id")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; first_name: string; last_name: string; department_id: string | null }[], { merge: false }>();

  const departmentIds = [
    ...new Set((employeeRows ?? []).map((row) => row.department_id).filter((value): value is string => value !== null)),
  ];
  const departmentNames = new Map<string, string>();
  if (departmentIds.length > 0) {
    const { data: departmentRows } = await supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", organizationId)
      .in("id", departmentIds)
      .overrideTypes<{ id: string; name: string }[], { merge: false }>();
    for (const row of departmentRows ?? []) {
      departmentNames.set(row.id, row.name);
    }
  }

  const employeeMap = new Map((employeeRows ?? []).map((row) => [row.id, row]));

  return data
    .map((row) => {
      const employee = employeeMap.get(row.employee_id);
      return {
        employeeId: row.employee_id,
        employeeName: employee ? `${employee.first_name} ${employee.last_name}` : "Unknown",
        departmentName: employee?.department_id ? (departmentNames.get(employee.department_id) ?? null) : null,
        daysPresent: Number(row.days_present),
        totalMinutes: Number(row.total_minutes),
      };
    })
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

export async function listAttendanceSummaryReportAction(
  filters: AttendanceSummaryReportFiltersInput,
  page: number,
): Promise<ActionResult<{ items: AttendanceSummaryRow[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = attendanceSummaryReportFiltersSchema.safeParse(filters);
  if (!parsed.success) {
    return { success: false, message: "Please check the selected dates." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const employeeIds = await resolveReportEmployeeIds(membership.organizationId, membership.role, user.id, parsed.data);

    if (employeeIds && employeeIds.length === 0) {
      return { success: true, data: { items: [], totalCount: 0, pageSize: ATTENDANCE_PAGE_SIZE } };
    }

    const rows = await buildAttendanceSummaryRows(supabase, membership.organizationId, parsed.data, employeeIds);

    const pageSize = ATTENDANCE_PAGE_SIZE;
    const from = (page - 1) * pageSize;
    const items = rows.slice(from, from + pageSize);

    return { success: true, data: { items, totalCount: rows.length, pageSize } };
  } catch {
    return { success: false, message: "Could not load the attendance summary report. Please try again." };
  }
}

export async function listAttendanceSummaryReportForExport(
  filters: AttendanceSummaryReportFiltersInput,
): Promise<AttendanceSummaryRow[]> {
  const { user, membership } = await requirePermission(canViewReports);

  const parsed = attendanceSummaryReportFiltersSchema.safeParse(filters);
  if (!parsed.success) return [];

  const supabase = await createSupabaseServerClient();
  const employeeIds = await resolveReportEmployeeIds(membership.organizationId, membership.role, user.id, parsed.data);

  if (employeeIds && employeeIds.length === 0) return [];

  return buildAttendanceSummaryRows(supabase, membership.organizationId, parsed.data, employeeIds);
}
