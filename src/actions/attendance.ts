"use server";

import { revalidatePath } from "next/cache";

import { getDirectReportEmployeeIds } from "@/actions/leave";
import { ATTENDANCE_PAGE_SIZE } from "@/constants";
import type { AttendanceStatus } from "@/enums";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { getOrganizationTimezoneCached } from "@/lib/organization/timezone";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { AttendanceEntryFilters, AttendanceEntryListItem, AttendanceEntryRow } from "@/types/attendance";
import { zonedWallTimeToUtcIso } from "@/utils/format-datetime";
import { canManageAttendance, canViewTeamAttendance } from "@/utils/permissions";
import { manualAttendanceEntrySchema } from "@/utils/validations";

const ATTENDANCE_PATH = "/attendance";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function toAttendanceListItems(
  supabase: SupabaseServerClient,
  rows: AttendanceEntryRow[],
  organizationId: string,
): Promise<AttendanceEntryListItem[]> {
  const employeeIds = [
    ...new Set(rows.flatMap((row) => [row.employee_id, row.edited_by].filter((v): v is string => v !== null))),
  ];

  const employeeMap = new Map<
    string,
    { first_name: string; last_name: string; avatar_path: string | null; department_id: string | null }
  >();

  if (employeeIds.length > 0) {
    const { data: employeeRows } = await supabase
      .from("employees")
      .select("id, first_name, last_name, avatar_path, department_id")
      .eq("organization_id", organizationId)
      .in("id", employeeIds)
      .overrideTypes<
        { id: string; first_name: string; last_name: string; avatar_path: string | null; department_id: string | null }[],
        { merge: false }
      >();

    for (const row of employeeRows ?? []) {
      employeeMap.set(row.id, row);
    }
  }

  const departmentIds = [...new Set([...employeeMap.values()].map((e) => e.department_id).filter((v): v is string => v !== null))];
  const departmentMap = new Map<string, string>();

  if (departmentIds.length > 0) {
    const { data: departmentRows } = await supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", organizationId)
      .in("id", departmentIds)
      .overrideTypes<{ id: string; name: string }[], { merge: false }>();

    for (const row of departmentRows ?? []) {
      departmentMap.set(row.id, row.name);
    }
  }

  return rows.map((row) => {
    const employee = employeeMap.get(row.employee_id);
    const editor = row.edited_by ? employeeMap.get(row.edited_by) : undefined;
    const avatarUrl = employee?.avatar_path
      ? supabase.storage.from(STORAGE_BUCKET).getPublicUrl(employee.avatar_path).data.publicUrl
      : null;

    return {
      id: row.id,
      employeeId: row.employee_id,
      employeeName: employee ? `${employee.first_name} ${employee.last_name}` : "Unknown",
      employeeAvatarUrl: avatarUrl,
      departmentName: employee?.department_id ? (departmentMap.get(employee.department_id) ?? null) : null,
      attendanceDate: row.attendance_date,
      clockInAt: row.clock_in_at,
      clockOutAt: row.clock_out_at,
      totalMinutes: row.total_minutes,
      status: row.status,
      source: row.source,
      notes: row.notes,
      editedByName: editor ? `${editor.first_name} ${editor.last_name}` : null,
      editReason: row.edit_reason,
    };
  });
}

async function listAttendanceEntries(
  organizationId: string,
  filters: AttendanceEntryFilters,
  page: number,
): Promise<{ items: AttendanceEntryListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = ATTENDANCE_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (filters.employeeIds && filters.employeeIds.length === 0) {
    return { items: [], totalCount: 0, pageSize };
  }

  let query = supabase.from("attendance_entries").select("*", { count: "exact" }).eq("organization_id", organizationId);

  if (filters.employeeIds) query = query.in("employee_id", filters.employeeIds);
  if (filters.status && filters.status.length > 0) query = query.in("status", filters.status);
  if (filters.dateFrom) query = query.gte("attendance_date", filters.dateFrom);
  if (filters.dateTo) query = query.lte("attendance_date", filters.dateTo);

  query = query.order("attendance_date", { ascending: false }).order("clock_in_at", { ascending: false }).range(from, to);

  const { data, count, error } = await query.overrideTypes<AttendanceEntryRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load attendance entries.");
  }

  const items = await toAttendanceListItems(supabase, data, organizationId);

  return { items, totalCount: count ?? 0, pageSize };
}

async function getEmployeeIdsForDepartment(
  supabase: SupabaseServerClient,
  organizationId: string,
  departmentId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from("employees")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("department_id", departmentId)
    .is("deleted_at", null)
    .overrideTypes<{ id: string }[], { merge: false }>();

  return (data ?? []).map((row) => row.id);
}

export async function getOrganizationTimezone(organizationId: string): Promise<string> {
  return getOrganizationTimezoneCached(organizationId);
}

export async function getMyOpenAttendanceEntry(
  organizationId: string,
  employeeId: string,
): Promise<AttendanceEntryListItem | null> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("attendance_entries")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("employee_id", employeeId)
    .eq("status", "OPEN")
    .maybeSingle<AttendanceEntryRow>();

  if (!data) return null;

  const [item] = await toAttendanceListItems(supabase, [data], organizationId);
  return item;
}

export interface MyAttendanceContext {
  organizationTimezone: string;
  openEntry: AttendanceEntryListItem | null;
}

export async function getMyAttendanceContextAction(): Promise<ActionResult<MyAttendanceContext>> {
  const { user, membership } = await requireOrganizationMembership();

  const [employeeId, organizationTimezone] = await Promise.all([
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);

  const openEntry = employeeId ? await getMyOpenAttendanceEntry(membership.organizationId, employeeId) : null;

  return { success: true, data: { organizationTimezone, openEntry } };
}

export interface TeamAttendanceContext {
  organizationTimezone: string;
  departments: { id: string; name: string }[];
}

export async function getTeamAttendanceContextAction(): Promise<ActionResult<TeamAttendanceContext>> {
  const { membership } = await requirePermission(canViewTeamAttendance);
  const supabase = await createSupabaseServerClient();

  const [organizationTimezone, { data: departments }] = await Promise.all([
    getOrganizationTimezone(membership.organizationId),
    supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", membership.organizationId)
      .eq("is_active", true)
      .order("name"),
  ]);

  return { success: true, data: { organizationTimezone, departments: departments ?? [] } };
}

export async function clockIn(): Promise<ActionResult<AttendanceEntryListItem>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_clock_in", { p_organization_id: membership.organizationId });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not clock in. Please try again." };
  }

  const [item] = await toAttendanceListItems(supabase, [data], membership.organizationId);
  revalidatePath(ATTENDANCE_PATH);

  return { success: true, data: item };
}

export async function clockOut(): Promise<ActionResult<AttendanceEntryListItem>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_clock_out", { p_organization_id: membership.organizationId });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not clock out. Please try again." };
  }

  const [item] = await toAttendanceListItems(supabase, [data], membership.organizationId);
  revalidatePath(ATTENDANCE_PATH);

  return { success: true, data: item };
}

export async function listMyAttendanceAction(
  filters: { dateFrom?: string; dateTo?: string; status?: AttendanceStatus[] },
  page: number,
): Promise<ActionResult<{ items: AttendanceEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) {
    return { success: true, data: { items: [], totalCount: 0, pageSize: ATTENDANCE_PAGE_SIZE } };
  }

  try {
    const data = await listAttendanceEntries(membership.organizationId, { ...filters, employeeIds: [employeeId] }, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load your attendance history. Please try again." };
  }
}

export async function listTeamAttendanceAction(
  page: number,
  scope: "team" | "all",
  filters: { employeeId?: string; departmentId?: string; status?: AttendanceStatus[]; dateFrom?: string; dateTo?: string },
): Promise<ActionResult<{ items: AttendanceEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canViewTeamAttendance);

  const effectiveScope = membership.role === "MANAGER" ? "team" : scope;

  let employeeIds: string[] | undefined;

  if (filters.employeeId) {
    employeeIds = [filters.employeeId];
  } else if (effectiveScope === "team") {
    const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
    employeeIds = viewerEmployeeId ? await getDirectReportEmployeeIds(membership.organizationId, viewerEmployeeId) : [];
  }

  if (filters.departmentId) {
    const supabase = await createSupabaseServerClient();
    const departmentEmployeeIds = await getEmployeeIdsForDepartment(supabase, membership.organizationId, filters.departmentId);
    employeeIds = employeeIds ? employeeIds.filter((id) => departmentEmployeeIds.includes(id)) : departmentEmployeeIds;
  }

  try {
    const data = await listAttendanceEntries(
      membership.organizationId,
      { employeeIds, status: filters.status, dateFrom: filters.dateFrom, dateTo: filters.dateTo },
      page,
    );
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load attendance records. Please try again." };
  }
}

export async function upsertManualAttendanceEntry(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  const { membership } = await requirePermission(canManageAttendance);

  const parsed = manualAttendanceEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const timezone = await getOrganizationTimezone(membership.organizationId);
  const clockInAt = zonedWallTimeToUtcIso(parsed.data.attendanceDate, parsed.data.clockInTime, timezone);
  const clockOutAt = parsed.data.clockOutTime
    ? zonedWallTimeToUtcIso(parsed.data.attendanceDate, parsed.data.clockOutTime, timezone)
    : null;

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_admin_upsert_attendance_entry", {
    p_organization_id: membership.organizationId,
    p_id: id,
    p_employee_id: parsed.data.employeeId,
    p_attendance_date: parsed.data.attendanceDate,
    p_clock_in_at: clockInAt,
    p_clock_out_at: clockOutAt,
    p_notes: parsed.data.notes,
    p_edit_reason: parsed.data.editReason,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not save the attendance entry. Please try again." };
  }

  revalidatePath(ATTENDANCE_PATH);

  return { success: true, data: { id: data.id } };
}
