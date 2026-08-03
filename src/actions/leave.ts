"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES, LEAVE_ATTACHMENT_SIGNED_URL_EXPIRY_SECONDS, LEAVE_PAGE_SIZE, MAX_LEAVE_ATTACHMENT_FILE_BYTES } from "@/constants";
import type { OrganizationRole, WeekdayNumber } from "@/enums";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { sendLeaveDecisionEmail, sendLeaveRequestSubmittedEmail, sendManagerReviewRequestEmail } from "@/lib/email/leave-email";
import { PRIVATE_STORAGE_BUCKET, STORAGE_BUCKET } from "@/lib/storage/bucket";
import { buildLeaveAttachmentStoragePath } from "@/lib/storage/leave-attachments";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type {
  LeaveBalanceListItem,
  LeaveBalanceRow,
  LeaveRequestAttachmentListItem,
  LeaveRequestAttachmentRow,
  LeaveRequestDetail,
  LeaveRequestFilters,
  LeaveRequestListItem,
  LeaveRequestRow,
  LeaveTypeListItem,
  LeaveTypeRow,
  WhoIsOutEntry,
} from "@/types/leave";
import { calculateAvailableBalance } from "@/utils/balance-math";
import { canManageLeave, canManageLeavePolicy } from "@/utils/permissions";
import {
  createLeaveRequestSchema,
  leaveBalanceAdjustSchema,
  leaveTypeSchema,
  rejectLeaveRequestSchema,
} from "@/utils/validations";
import { calculateWorkingDays } from "@/utils/working-days";

const TIME_OFF_PATH = "/time-off";
const LEAVE_SETTINGS_PATH = "/settings/leave";
const LEAVE_BALANCES_PATH = "/settings/leave/balances";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function getLeaveRequestDeepLink(requestId: string): string {
  return `${getAppUrl()}${TIME_OFF_PATH}?leaveRequestId=${requestId}`;
}

function getAvatarUrl(supabase: SupabaseServerClient, avatarPath: string | null): string | null {
  if (!avatarPath) return null;
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(avatarPath).data.publicUrl;
}

async function lookupEmployeeNames(
  supabase: SupabaseServerClient,
  ids: string[],
  organizationId: string,
): Promise<Map<string, { name: string; avatarPath: string | null }>> {
  const map = new Map<string, { name: string; avatarPath: string | null }>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from("employees")
    .select("id, first_name, last_name, avatar_path")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; first_name: string; last_name: string; avatar_path: string | null }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, { name: `${row.first_name} ${row.last_name}`, avatarPath: row.avatar_path });
  }
  return map;
}

async function lookupLeaveTypeNames(
  supabase: SupabaseServerClient,
  ids: string[],
  organizationId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from("leave_types")
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; name: string }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, row.name);
  }
  return map;
}

export async function getOrganizationWorkingDays(organizationId: string): Promise<WeekdayNumber[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("organizations")
    .select("working_days")
    .eq("id", organizationId)
    .single()
    .overrideTypes<{ working_days: WeekdayNumber[] }, { merge: false }>();

  return data?.working_days ?? [1, 2, 3, 4, 5];
}

export async function listLeaveTypes(organizationId: string): Promise<LeaveTypeListItem[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("leave_types")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name")
    .overrideTypes<LeaveTypeRow[], { merge: false }>();

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    defaultAnnualAllowance: row.default_annual_allowance,
    isPaid: row.is_paid,
    requiresApproval: row.requires_approval,
    allowNegativeBalance: row.allow_negative_balance,
    isActive: row.is_active,
  }));
}

export interface NewLeaveRequestContext {
  leaveTypes: LeaveTypeListItem[];
  workingDays: WeekdayNumber[];
}

export async function getNewLeaveRequestContextAction(): Promise<ActionResult<NewLeaveRequestContext>> {
  const { membership } = await requireOrganizationMembership();

  const [leaveTypes, workingDays] = await Promise.all([
    listLeaveTypes(membership.organizationId),
    getOrganizationWorkingDays(membership.organizationId),
  ]);

  return { success: true, data: { leaveTypes, workingDays } };
}

type LeaveBalanceFilters = { employeeId?: string; employeeIds?: string[]; leaveTypeId?: string; year?: number };

export async function listLeaveBalances(
  organizationId: string,
  filters: LeaveBalanceFilters,
  page: number,
): Promise<{ items: LeaveBalanceListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = LEAVE_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (filters.employeeIds && filters.employeeIds.length === 0) {
    return { items: [], totalCount: 0, pageSize };
  }

  let query = supabase.from("leave_balances").select("*", { count: "exact" }).eq("organization_id", organizationId);

  if (filters.employeeId) query = query.eq("employee_id", filters.employeeId);
  if (filters.employeeIds) query = query.in("employee_id", filters.employeeIds);
  if (filters.leaveTypeId) query = query.eq("leave_type_id", filters.leaveTypeId);
  if (filters.year) query = query.eq("year", filters.year);

  query = query.order("year", { ascending: false }).range(from, to);

  const { data, count, error } = await query.overrideTypes<LeaveBalanceRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load leave balances.");
  }

  const items = await toBalanceListItems(supabase, data, organizationId);

  return { items, totalCount: count ?? 0, pageSize };
}

export async function listLeaveBalancesForExport(
  organizationId: string,
  filters: LeaveBalanceFilters,
): Promise<LeaveBalanceListItem[]> {
  const supabase = await createSupabaseServerClient();

  if (filters.employeeIds && filters.employeeIds.length === 0) {
    return [];
  }

  let query = supabase.from("leave_balances").select("*").eq("organization_id", organizationId);

  if (filters.employeeId) query = query.eq("employee_id", filters.employeeId);
  if (filters.employeeIds) query = query.in("employee_id", filters.employeeIds);
  if (filters.leaveTypeId) query = query.eq("leave_type_id", filters.leaveTypeId);
  if (filters.year) query = query.eq("year", filters.year);

  query = query.order("year", { ascending: false });

  const { data, error } = await query.overrideTypes<LeaveBalanceRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load leave balances.");
  }

  return toBalanceListItems(supabase, data, organizationId);
}

export async function getEmployeeLeaveBalances(
  organizationId: string,
  employeeId: string,
  year: number,
): Promise<LeaveBalanceListItem[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("leave_balances")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("employee_id", employeeId)
    .eq("year", year)
    .overrideTypes<LeaveBalanceRow[], { merge: false }>();

  return toBalanceListItems(supabase, data ?? [], organizationId);
}

export async function getMyLeaveBalancesAction(): Promise<ActionResult<LeaveBalanceListItem[]>> {
  const { user, membership } = await requireOrganizationMembership();

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) {
    return { success: true, data: [] };
  }

  const balances = await getEmployeeLeaveBalances(membership.organizationId, employeeId, new Date().getFullYear());
  return { success: true, data: balances };
}

async function toBalanceListItems(
  supabase: SupabaseServerClient,
  rows: LeaveBalanceRow[],
  organizationId: string,
): Promise<LeaveBalanceListItem[]> {
  const employeeIds = [...new Set(rows.map((r) => r.employee_id))];
  const leaveTypeIds = [...new Set(rows.map((r) => r.leave_type_id))];

  const [employeeNames, leaveTypeNames] = await Promise.all([
    lookupEmployeeNames(supabase, employeeIds, organizationId),
    lookupLeaveTypeNames(supabase, leaveTypeIds, organizationId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    employeeId: row.employee_id,
    employeeName: employeeNames.get(row.employee_id)?.name ?? "Unknown",
    leaveTypeId: row.leave_type_id,
    leaveTypeName: leaveTypeNames.get(row.leave_type_id) ?? "Unknown",
    year: row.year,
    allocatedDays: row.allocated_days,
    usedDays: row.used_days,
    pendingDays: row.pending_days,
    adjustmentDays: row.adjustment_days,
    availableDays: calculateAvailableBalance({
      allocatedDays: row.allocated_days,
      adjustmentDays: row.adjustment_days,
      usedDays: row.used_days,
      pendingDays: row.pending_days,
    }),
  }));
}

export async function getDirectReportEmployeeIds(
  organizationId: string,
  managerEmployeeId: string,
): Promise<string[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("employees")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("manager_employee_id", managerEmployeeId)
    .is("deleted_at", null)
    .overrideTypes<{ id: string }[], { merge: false }>();

  return (data ?? []).map((row) => row.id);
}

export async function listLeaveRequests(
  organizationId: string,
  filters: LeaveRequestFilters,
  page: number,
): Promise<{ items: LeaveRequestListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = LEAVE_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from("leave_requests").select("*", { count: "exact" }).eq("organization_id", organizationId);

  if (filters.employeeIds) {
    if (filters.employeeIds.length === 0) {
      return { items: [], totalCount: 0, pageSize };
    }
    query = query.in("employee_id", filters.employeeIds);
  }
  if (filters.status && filters.status.length > 0) {
    query = query.in("status", filters.status);
  }
  if (filters.startDateFrom) {
    query = query.gte("start_date", filters.startDateFrom);
  }

  query = query.order("requested_at", { ascending: false }).range(from, to);

  const { data, count, error } = await query.overrideTypes<LeaveRequestRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load leave requests.");
  }

  const items = await toRequestListItems(supabase, data, organizationId);

  return { items, totalCount: count ?? 0, pageSize };
}

async function toRequestListItems(
  supabase: SupabaseServerClient,
  rows: LeaveRequestRow[],
  organizationId: string,
): Promise<LeaveRequestListItem[]> {
  const employeeIds = [...new Set(rows.map((r) => r.employee_id))];
  const approverIds = [...new Set(rows.map((r) => r.approver_employee_id).filter((v): v is string => v !== null))];
  const leaveTypeIds = [...new Set(rows.map((r) => r.leave_type_id))];

  const [employeeNames, approverNames, leaveTypeNames] = await Promise.all([
    lookupEmployeeNames(supabase, employeeIds, organizationId),
    lookupEmployeeNames(supabase, approverIds, organizationId),
    lookupLeaveTypeNames(supabase, leaveTypeIds, organizationId),
  ]);

  return rows.map((row) => {
    const employee = employeeNames.get(row.employee_id);
    return {
      id: row.id,
      employeeId: row.employee_id,
      employeeName: employee?.name ?? "Unknown",
      employeeAvatarUrl: getAvatarUrl(supabase, employee?.avatarPath ?? null),
      leaveTypeId: row.leave_type_id,
      leaveTypeName: leaveTypeNames.get(row.leave_type_id) ?? "Unknown",
      startDate: row.start_date,
      endDate: row.end_date,
      requestedDays: row.requested_days,
      reason: row.reason,
      status: row.status,
      approverEmployeeId: row.approver_employee_id,
      approverName: row.approver_employee_id ? (approverNames.get(row.approver_employee_id)?.name ?? null) : null,
      approverComment: row.approver_comment,
      requestedAt: row.requested_at,
      decidedAt: row.decided_at,
    };
  });
}

export async function getWhoIsOut(organizationId: string, year: number, month: number): Promise<WhoIsOutEntry[]> {
  const supabase = await createSupabaseServerClient();

  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthEnd = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data, error } = await supabase
    .from("leave_requests")
    .select("employee_id, leave_type_id, start_date, end_date")
    .eq("organization_id", organizationId)
    .eq("status", "APPROVED")
    .lte("start_date", monthEnd)
    .gte("end_date", monthStart)
    .order("start_date")
    .overrideTypes<
      { employee_id: string; leave_type_id: string; start_date: string; end_date: string }[],
      { merge: false }
    >();

  if (error || !data) {
    throw new Error("Could not load who's out.");
  }

  const employeeIds = [...new Set(data.map((r) => r.employee_id))];
  const leaveTypeIds = [...new Set(data.map((r) => r.leave_type_id))];

  const [employeeNames, leaveTypeNames] = await Promise.all([
    lookupEmployeeNames(supabase, employeeIds, organizationId),
    lookupLeaveTypeNames(supabase, leaveTypeIds, organizationId),
  ]);

  return data.map((row) => {
    const employee = employeeNames.get(row.employee_id);
    return {
      employeeId: row.employee_id,
      employeeName: employee?.name ?? "Unknown",
      employeeAvatarUrl: getAvatarUrl(supabase, employee?.avatarPath ?? null),
      leaveTypeName: leaveTypeNames.get(row.leave_type_id) ?? "Unknown",
      startDate: row.start_date,
      endDate: row.end_date,
    };
  });
}

async function getLeaveRequestDetail(
  organizationId: string,
  requestId: string,
  viewer: { employeeId: string | null; role: OrganizationRole },
): Promise<LeaveRequestDetail | null> {
  const supabase = await createSupabaseServerClient();

  const { data: row } = await supabase
    .from("leave_requests")
    .select("*")
    .eq("id", requestId)
    .eq("organization_id", organizationId)
    .maybeSingle<LeaveRequestRow>();

  if (!row) return null;

  const [listItem] = await toRequestListItems(supabase, [row], organizationId);

  const { data: attachmentRows } = await supabase
    .from("leave_request_attachments")
    .select("*")
    .eq("leave_request_id", requestId)
    .order("created_at")
    .overrideTypes<LeaveRequestAttachmentRow[], { merge: false }>();

  const uploaderIds = [
    ...new Set((attachmentRows ?? []).map((a) => a.uploaded_by).filter((v): v is string => v !== null)),
  ];
  const uploaderNames = await lookupEmployeeNames(supabase, uploaderIds, organizationId);

  const attachments: LeaveRequestAttachmentListItem[] = (attachmentRows ?? []).map((a) => ({
    id: a.id,
    originalFilename: a.original_filename,
    mimeType: a.mime_type,
    fileSize: a.file_size,
    uploadedByName: a.uploaded_by ? (uploaderNames.get(a.uploaded_by)?.name ?? "Unknown") : "Unknown",
    createdAt: a.created_at,
  }));

  const { data: employeeRow } = await supabase
    .from("employees")
    .select("manager_employee_id")
    .eq("id", row.employee_id)
    .eq("organization_id", organizationId)
    .maybeSingle<{ manager_employee_id: string | null }>();

  const managerEmployeeId = employeeRow?.manager_employee_id ?? null;

  const isAdminHr = viewer.role === "ADMIN" || viewer.role === "HR";
  const isManagerOfRequester =
    viewer.role === "MANAGER" && managerEmployeeId !== null && managerEmployeeId === viewer.employeeId;
  const canDecide = row.status === "PENDING" && (isAdminHr || isManagerOfRequester);
  const canNotifyManager = row.status === "PENDING" && isAdminHr && managerEmployeeId !== null;

  return { ...listItem, attachments, managerEmployeeId, canDecide, canNotifyManager };
}

async function getActiveHrWorkEmails(organizationId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();

  const { data: memberships } = await supabase
    .from("organization_memberships")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("role", "HR")
    .eq("status", "ACTIVE")
    .overrideTypes<{ user_id: string }[], { merge: false }>();

  const userIds = (memberships ?? []).map((m) => m.user_id);
  if (userIds.length === 0) return [];

  const { data: employees } = await supabase
    .from("employees")
    .select("work_email")
    .eq("organization_id", organizationId)
    .in("user_id", userIds)
    .is("deleted_at", null)
    .overrideTypes<{ work_email: string }[], { merge: false }>();

  return [...new Set((employees ?? []).map((e) => e.work_email))];
}

async function getEmployeeContactForNotification(
  organizationId: string,
  employeeId: string,
): Promise<{ workEmail: string; name: string } | null> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("employees")
    .select("work_email, first_name, last_name")
    .eq("organization_id", organizationId)
    .eq("id", employeeId)
    .maybeSingle<{ work_email: string; first_name: string; last_name: string }>();

  if (!data) return null;

  return { workEmail: data.work_email, name: `${data.first_name} ${data.last_name}` };
}

async function getManagerContact(
  organizationId: string,
  employeeId: string,
): Promise<{ id: string; workEmail: string; name: string } | null> {
  const supabase = await createSupabaseServerClient();

  const { data: employee } = await supabase
    .from("employees")
    .select("manager_employee_id")
    .eq("organization_id", organizationId)
    .eq("id", employeeId)
    .maybeSingle<{ manager_employee_id: string | null }>();

  if (!employee?.manager_employee_id) return null;

  const contact = await getEmployeeContactForNotification(organizationId, employee.manager_employee_id);
  if (!contact) return null;

  return { id: employee.manager_employee_id, workEmail: contact.workEmail, name: contact.name };
}

export async function listLeaveTypesAction(): Promise<ActionResult<LeaveTypeListItem[]>> {
  const { membership } = await requireOrganizationMembership();

  try {
    const data = await listLeaveTypes(membership.organizationId);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load leave types. Please try again." };
  }
}

export async function createLeaveType(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageLeavePolicy);

  const parsed = leaveTypeSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("leave_types")
    .insert({
      organization_id: membership.organizationId,
      name: parsed.data.name,
      description: parsed.data.description,
      color: parsed.data.color,
      default_annual_allowance: parsed.data.defaultAnnualAllowance,
      is_paid: parsed.data.isPaid,
      requires_approval: parsed.data.requiresApproval,
      allow_negative_balance: parsed.data.allowNegativeBalance,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create leave type. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "leave_type.create",
    entityType: "leave_type",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(LEAVE_SETTINGS_PATH);

  return { success: true };
}

export async function updateLeaveType(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageLeavePolicy);

  const parsed = leaveTypeSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("leave_types")
    .select("name, description, color, default_annual_allowance, is_paid, requires_approval, allow_negative_balance")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Leave type not found." };
  }

  const { error } = await supabase
    .from("leave_types")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
      color: parsed.data.color,
      default_annual_allowance: parsed.data.defaultAnnualAllowance,
      is_paid: parsed.data.isPaid,
      requires_approval: parsed.data.requiresApproval,
      allow_negative_balance: parsed.data.allowNegativeBalance,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update leave type. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "leave_type.update",
    entityType: "leave_type",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(LEAVE_SETTINGS_PATH);

  return { success: true };
}

export async function setLeaveTypeActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageLeavePolicy);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("leave_types")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update leave type. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "leave_type.reactivate" : "leave_type.deactivate",
    entityType: "leave_type",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(LEAVE_SETTINGS_PATH);

  return { success: true };
}

export async function listLeaveBalancesAction(
  filters: { employeeId?: string; leaveTypeId?: string; year?: number },
  page: number,
): Promise<ActionResult<{ items: LeaveBalanceListItem[]; totalCount: number; pageSize: number }>> {
  const { membership } = await requirePermission(canManageLeavePolicy);

  try {
    const data = await listLeaveBalances(membership.organizationId, filters, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load leave balances. Please try again." };
  }
}

export async function upsertLeaveBalance(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageLeavePolicy);

  const parsed = leaveBalanceAdjustSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("leave_balances").upsert(
    {
      organization_id: membership.organizationId,
      employee_id: parsed.data.employeeId,
      leave_type_id: parsed.data.leaveTypeId,
      year: parsed.data.year,
      allocated_days: parsed.data.allocatedDays,
      adjustment_days: parsed.data.adjustmentDays,
    },
    { onConflict: "employee_id,leave_type_id,year" },
  );

  if (error) {
    return { success: false, message: "Could not save the leave balance. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "leave_balance.upsert",
    entityType: "leave_balance",
    afterValues: parsed.data,
  });

  revalidatePath(LEAVE_BALANCES_PATH);
  revalidatePath(TIME_OFF_PATH);

  return { success: true };
}

export async function listMyLeaveRequestsAction(
  page: number,
): Promise<ActionResult<{ items: LeaveRequestListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) {
    return { success: true, data: { items: [], totalCount: 0, pageSize: LEAVE_PAGE_SIZE } };
  }

  try {
    const data = await listLeaveRequests(membership.organizationId, { employeeIds: [employeeId] }, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load your leave requests. Please try again." };
  }
}

export async function createLeaveRequest(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = createLeaveRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) {
    return { success: false, message: "No employee record is linked to your account." };
  }

  const workingDays = await getOrganizationWorkingDays(membership.organizationId);
  const requestedDays = calculateWorkingDays(parsed.data.startDate, parsed.data.endDate, workingDays);

  if (requestedDays <= 0) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: { endDate: ["The selected dates do not include any working days."] },
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_create_leave_request", {
    p_organization_id: membership.organizationId,
    p_leave_type_id: parsed.data.leaveTypeId,
    p_start_date: parsed.data.startDate,
    p_end_date: parsed.data.endDate,
    p_requested_days: requestedDays,
    p_reason: parsed.data.reason,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not submit your leave request. Please try again." };
  }

  revalidatePath(TIME_OFF_PATH);
  after(async () => {
    const [hrEmails, employeeContact, { data: leaveType }] = await Promise.all([
      getActiveHrWorkEmails(membership.organizationId),
      getEmployeeContactForNotification(membership.organizationId, employeeId),
      supabase.from("leave_types").select("name").eq("id", parsed.data.leaveTypeId).maybeSingle<{ name: string }>(),
    ]);

    if (hrEmails.length === 0 || !employeeContact) return;

    const actionUrl = getLeaveRequestDeepLink(data.id);
    await Promise.all(
      hrEmails.map((to) =>
        sendLeaveRequestSubmittedEmail({
          to,
          employeeName: employeeContact.name,
          leaveTypeName: leaveType?.name ?? "Leave",
          startDate: parsed.data.startDate,
          endDate: parsed.data.endDate,
          requestedDays,
          reason: parsed.data.reason,
          actionUrl,
        }),
      ),
    );
  });

  return { success: true, data: { id: data.id } };
}

export async function cancelLeaveRequest(requestId: string): Promise<ActionResult> {
  await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("fn_cancel_leave_request", { p_request_id: requestId });

  if (error) {
    return { success: false, message: error.message || "Could not cancel this leave request. Please try again." };
  }

  revalidatePath(TIME_OFF_PATH);

  return { success: true };
}

export async function listLeaveApprovalQueueAction(
  page: number,
  scope: "team" | "all",
): Promise<ActionResult<{ items: LeaveRequestListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canManageLeave);

  const effectiveScope = membership.role === "MANAGER" ? "team" : scope;

  let employeeIds: string[] | undefined;
  if (effectiveScope === "team") {
    const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
    employeeIds = viewerEmployeeId ? await getDirectReportEmployeeIds(membership.organizationId, viewerEmployeeId) : [];
  }

  try {
    const data = await listLeaveRequests(membership.organizationId, { employeeIds, status: ["PENDING"] }, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load the approval queue. Please try again." };
  }
}

async function notifyRequesterOfDecision(
  decided: LeaveRequestRowForDecision,
  status: "APPROVED" | "REJECTED",
  comment: string | null,
): Promise<void> {
  const supabase = await createSupabaseServerClient();

  const [employeeContact, { data: leaveType }] = await Promise.all([
    getEmployeeContactForNotification(decided.organization_id, decided.employee_id),
    supabase.from("leave_types").select("name").eq("id", decided.leave_type_id).maybeSingle<{ name: string }>(),
  ]);

  if (!employeeContact) return;

  await sendLeaveDecisionEmail({
    to: employeeContact.workEmail,
    employeeName: employeeContact.name,
    leaveTypeName: leaveType?.name ?? "Leave",
    startDate: decided.start_date,
    endDate: decided.end_date,
    status,
    comment,
    actionUrl: getLeaveRequestDeepLink(decided.id),
  });
}

type LeaveRequestRowForDecision = {
  id: string;
  organization_id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
};

export async function approveLeaveRequest(requestId: string): Promise<ActionResult> {
  await requirePermission(canManageLeave);

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_approve_leave_request", { p_request_id: requestId });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not approve this leave request. Please try again." };
  }

  revalidatePath(TIME_OFF_PATH);

  void notifyRequesterOfDecision(data, "APPROVED", null);

  return { success: true };
}

export async function rejectLeaveRequest(requestId: string, input: unknown): Promise<ActionResult> {
  await requirePermission(canManageLeave);

  const parsed = rejectLeaveRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_reject_leave_request", {
    p_request_id: requestId,
    p_comment: parsed.data.comment,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not reject this leave request. Please try again." };
  }

  revalidatePath(TIME_OFF_PATH);

  void notifyRequesterOfDecision(data, "REJECTED", parsed.data.comment);

  return { success: true };
}

export async function getWhoIsOutAction(year: number, month: number): Promise<ActionResult<WhoIsOutEntry[]>> {
  const { membership } = await requireOrganizationMembership();

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { success: false, message: "Invalid month." };
  }

  try {
    const data = await getWhoIsOut(membership.organizationId, year, month);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load who's out. Please try again." };
  }
}

export async function getLeaveRequestDetailAction(requestId: string): Promise<ActionResult<LeaveRequestDetail>> {
  const { user, membership } = await requireOrganizationMembership();

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  const detail = await getLeaveRequestDetail(membership.organizationId, requestId, {
    employeeId,
    role: membership.role,
  });

  if (!detail) {
    return { success: false, message: "Leave request not found." };
  }

  return { success: true, data: detail };
}

export async function uploadLeaveRequestAttachment(
  requestId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requireOrganizationMembership();

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) {
    return { success: false, message: "No employee record is linked to your account." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: request, error: requestError } = await supabase
    .from("leave_requests")
    .select("id, employee_id, status")
    .eq("id", requestId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (requestError || !request) {
    return { success: false, message: "Leave request not found." };
  }

  if (request.employee_id !== employeeId) {
    return { success: false, message: "You can only attach files to your own leave requests." };
  }

  if (request.status !== "PENDING") {
    return { success: false, message: "Attachments can only be added while the request is pending." };
  }

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "No file was provided." };
  }

  if (!ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES)[number])) {
    return { success: false, message: "Unsupported file type. Use PNG, JPEG, WebP, or PDF." };
  }

  if (file.size > MAX_LEAVE_ATTACHMENT_FILE_BYTES) {
    return { success: false, message: "File is too large. Max size is 5MB." };
  }

  const path = buildLeaveAttachmentStoragePath(membership.organizationId, employeeId, requestId, file.name);

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { success: false, message: "Could not upload attachment. Please try again." };
  }

  const { data: attachment, error: insertError } = await supabase
    .from("leave_request_attachments")
    .insert({
      organization_id: membership.organizationId,
      leave_request_id: requestId,
      employee_id: employeeId,
      original_filename: file.name,
      storage_path: path,
      mime_type: file.type,
      file_size: file.size,
      uploaded_by: employeeId,
    })
    .select("id")
    .single();

  if (insertError || !attachment) {
    await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([path]);
    return { success: false, message: "Could not save the attachment. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "leave_request.attachment_upload",
    entityType: "leave_request_attachment",
    entityId: attachment.id,
    afterValues: {
      leave_request_id: requestId,
      original_filename: file.name,
      mime_type: file.type,
      file_size: file.size,
    },
  });

  revalidatePath(TIME_OFF_PATH);

  return { success: true, data: { id: attachment.id } };
}

export async function getLeaveAttachmentDownloadUrlAction(
  attachmentId: string,
): Promise<ActionResult<{ url: string }>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data: attachment, error } = await supabase
    .from("leave_request_attachments")
    .select("storage_path")
    .eq("id", attachmentId)
    .eq("organization_id", membership.organizationId)
    .maybeSingle();

  if (error || !attachment) {
    return { success: false, message: "Attachment not found." };
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrl(attachment.storage_path, LEAVE_ATTACHMENT_SIGNED_URL_EXPIRY_SECONDS);

  if (signError || !signed) {
    return { success: false, message: "Could not generate a download link. Please try again." };
  }

  return { success: true, data: { url: signed.signedUrl } };
}

export async function notifyManagerToReviewLeaveRequest(requestId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageLeavePolicy);

  const supabase = await createSupabaseServerClient();

  const { data: request, error: requestError } = await supabase
    .from("leave_requests")
    .select("employee_id, leave_type_id, start_date, end_date, status")
    .eq("id", requestId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (requestError || !request) {
    return { success: false, message: "Leave request not found." };
  }

  if (request.status !== "PENDING") {
    return { success: false, message: "This request is no longer pending approval." };
  }

  const [manager, employeeContact, { data: leaveType }] = await Promise.all([
    getManagerContact(membership.organizationId, request.employee_id),
    getEmployeeContactForNotification(membership.organizationId, request.employee_id),
    supabase.from("leave_types").select("name").eq("id", request.leave_type_id).maybeSingle<{ name: string }>(),
  ]);

  if (!manager) {
    return { success: false, message: "This employee has no manager on file." };
  }

  if (!employeeContact) {
    return { success: false, message: "Could not resolve the employee's details." };
  }

  const result = await sendManagerReviewRequestEmail({
    to: manager.workEmail,
    employeeName: employeeContact.name,
    leaveTypeName: leaveType?.name ?? "Leave",
    startDate: request.start_date,
    endDate: request.end_date,
    actionUrl: getLeaveRequestDeepLink(requestId),
  });

  if (!result.success) {
    return { success: false, message: "Could not send the email. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "leave_request.manager_notified",
    entityType: "leave_request",
    entityId: requestId,
    afterValues: { manager_employee_id: manager.id, notified_employee_id: request.employee_id },
  });

  return { success: true };
}
