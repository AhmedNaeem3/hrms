"use server";

import { revalidatePath } from "next/cache";

import { getOrganizationTimezone } from "@/actions/attendance";
import { getDirectReportEmployeeIds } from "@/actions/leave";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type {
  EmployeeOnboardingTaskListItem,
  EmployeeOnboardingTaskRow,
  OnboardingCompletionTrendPoint,
  OnboardingProjectProgressListItem,
  OnboardingTemplateListItem,
  OnboardingTemplateRow,
  OnboardingTemplateTaskListItem,
  OnboardingTemplateTaskRow,
} from "@/types/onboarding";
import { zonedDateFromIso } from "@/utils/format-datetime";
import { canAssignOnboardingTemplate, canManageOnboardingTemplates, canViewTeamOnboarding } from "@/utils/permissions";
import {
  onboardingTemplateSchema,
  onboardingTemplateTaskSchema,
  updateOnboardingTaskProgressSchema,
} from "@/utils/validations";

const TREND_WINDOW_DAYS = 30;

const ONBOARDING_PATH = "/onboarding";
const ONBOARDING_SETTINGS_PATH = "/settings/onboarding";
const ONBOARDING_PAGE_SIZE = 20;

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function getAvatarUrl(supabase: SupabaseServerClient, avatarPath: string | null): string | null {
  if (!avatarPath) return null;
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(avatarPath).data.publicUrl;
}

export async function getMyEmployeeIdAction(): Promise<ActionResult<string | null>> {
  const { user, membership } = await requireOrganizationMembership();
  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  return { success: true, data: employeeId };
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

async function toTaskListItems(
  supabase: SupabaseServerClient,
  rows: EmployeeOnboardingTaskRow[],
  organizationId: string,
): Promise<EmployeeOnboardingTaskListItem[]> {
  const employeeIds = [...new Set(rows.map((r) => r.employee_id))];
  const assigneeIds = [...new Set(rows.map((r) => r.assignee_employee_id).filter((v): v is string => v !== null))];
  const completedByIds = [...new Set(rows.map((r) => r.completed_by).filter((v): v is string => v !== null))];

  const [employeeNames, assigneeNames, completedByNames] = await Promise.all([
    lookupEmployeeNames(supabase, employeeIds, organizationId),
    lookupEmployeeNames(supabase, assigneeIds, organizationId),
    lookupEmployeeNames(supabase, completedByIds, organizationId),
  ]);

  return rows.map((row) => {
    const employee = employeeNames.get(row.employee_id);
    return {
      id: row.id,
      employeeId: row.employee_id,
      employeeName: employee?.name ?? "Unknown",
      employeeAvatarUrl: getAvatarUrl(supabase, employee?.avatarPath ?? null),
      title: row.title,
      description: row.description,
      assigneeType: row.assignee_type,
      assigneeEmployeeId: row.assignee_employee_id,
      assigneeName: row.assignee_employee_id ? (assigneeNames.get(row.assignee_employee_id)?.name ?? null) : null,
      dueDate: row.due_date,
      status: row.status,
      completedAt: row.completed_at,
      completedByName: row.completed_by ? (completedByNames.get(row.completed_by)?.name ?? null) : null,
      progressPercent: row.progress_percent,
      progressNote: row.progress_note,
    };
  });
}

function effectiveProgress(row: { status: string; progress_percent: number }): number {
  return row.status === "COMPLETED" ? 100 : row.progress_percent;
}

export async function listOnboardingTemplates(organizationId: string): Promise<OnboardingTemplateListItem[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("onboarding_templates")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name")
    .overrideTypes<OnboardingTemplateRow[], { merge: false }>();

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    isActive: row.is_active,
  }));
}

export async function listOnboardingTemplatesAction(): Promise<ActionResult<OnboardingTemplateListItem[]>> {
  const { membership } = await requirePermission(canAssignOnboardingTemplate);

  try {
    const data = await listOnboardingTemplates(membership.organizationId);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load onboarding templates. Please try again." };
  }
}

export async function createOnboardingTemplate(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const parsed = onboardingTemplateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("onboarding_templates")
    .insert({ organization_id: membership.organizationId, name: parsed.data.name, description: parsed.data.description })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create onboarding template. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "onboarding_template.create",
    entityType: "onboarding_template",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true, data: { id: data.id } };
}

export async function updateOnboardingTemplate(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const parsed = onboardingTemplateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("onboarding_templates")
    .select("name, description")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Onboarding template not found." };
  }

  const { error } = await supabase
    .from("onboarding_templates")
    .update({ name: parsed.data.name, description: parsed.data.description })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update onboarding template. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "onboarding_template.update",
    entityType: "onboarding_template",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true };
}

export async function setOnboardingTemplateActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("onboarding_templates")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update onboarding template. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "onboarding_template.reactivate" : "onboarding_template.deactivate",
    entityType: "onboarding_template",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true };
}

export async function listOnboardingTemplateTasksAction(
  templateId: string,
): Promise<ActionResult<OnboardingTemplateTaskListItem[]>> {
  const { membership } = await requirePermission(canManageOnboardingTemplates);

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("onboarding_template_tasks")
    .select("*")
    .eq("organization_id", membership.organizationId)
    .eq("template_id", templateId)
    .order("sort_order")
    .overrideTypes<OnboardingTemplateTaskRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load template tasks. Please try again." };
  }

  return {
    success: true,
    data: (data ?? []).map((row) => ({
      id: row.id,
      templateId: row.template_id,
      title: row.title,
      description: row.description,
      dueDayOffset: row.due_day_offset,
      defaultAssigneeType: row.default_assignee_type,
      isRequired: row.is_required,
      sortOrder: row.sort_order,
    })),
  };
}

export async function createOnboardingTemplateTask(templateId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const parsed = onboardingTemplateTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: template, error: templateError } = await supabase
    .from("onboarding_templates")
    .select("id")
    .eq("id", templateId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (templateError || !template) {
    return { success: false, message: "Onboarding template not found." };
  }

  const { data, error } = await supabase
    .from("onboarding_template_tasks")
    .insert({
      organization_id: membership.organizationId,
      template_id: templateId,
      title: parsed.data.title,
      description: parsed.data.description,
      due_day_offset: parsed.data.dueDayOffset,
      default_assignee_type: parsed.data.defaultAssigneeType,
      is_required: parsed.data.isRequired,
      sort_order: parsed.data.sortOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create template task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "onboarding_template_task.create",
    entityType: "onboarding_template_task",
    entityId: data.id,
    afterValues: { template_id: templateId, ...parsed.data },
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true };
}

export async function updateOnboardingTemplateTask(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const parsed = onboardingTemplateTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("onboarding_template_tasks")
    .select("title, description, due_day_offset, default_assignee_type, is_required, sort_order")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Template task not found." };
  }

  const { error } = await supabase
    .from("onboarding_template_tasks")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      due_day_offset: parsed.data.dueDayOffset,
      default_assignee_type: parsed.data.defaultAssigneeType,
      is_required: parsed.data.isRequired,
      sort_order: parsed.data.sortOrder,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update template task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "onboarding_template_task.update",
    entityType: "onboarding_template_task",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true };
}

export async function deleteOnboardingTemplateTask(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageOnboardingTemplates);

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("onboarding_template_tasks")
    .select("title, template_id")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Template task not found." };
  }

  const { error } = await supabase
    .from("onboarding_template_tasks")
    .delete()
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not delete template task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "onboarding_template_task.delete",
    entityType: "onboarding_template_task",
    entityId: id,
    beforeValues: before,
  });

  revalidatePath(ONBOARDING_SETTINGS_PATH);

  return { success: true };
}

export async function assignOnboardingTemplateAction(
  employeeId: string,
  templateId: string,
): Promise<ActionResult<{ taskCount: number }>> {

  const { membership } = await requirePermission(canAssignOnboardingTemplate);

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_assign_onboarding_template", {
    p_organization_id: membership.organizationId,
    p_employee_id: employeeId,
    p_template_id: templateId,
  });

  if (error || data === null) {
    return { success: false, message: error?.message || "Could not assign this template. Please try again." };
  }

  revalidatePath(ONBOARDING_PATH);
  revalidatePath(`/people/${employeeId}`);

  return { success: true, data: { taskCount: data } };
}

export async function listEmployeeOnboardingTasksAction(
  employeeId: string,
): Promise<ActionResult<EmployeeOnboardingTaskListItem[]>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employee_onboarding_tasks")
    .select("*")
    .eq("organization_id", membership.organizationId)
    .eq("employee_id", employeeId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .overrideTypes<EmployeeOnboardingTaskRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load onboarding tasks. Please try again." };
  }

  const items = await toTaskListItems(supabase, data ?? [], membership.organizationId);

  return { success: true, data: items };
}

export async function listTeamOnboardingTasksAction(
  page: number,
  scope: "team" | "all",
  filters: { status?: EmployeeOnboardingTaskRow["status"][] },
): Promise<ActionResult<{ items: EmployeeOnboardingTaskListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requirePermission(canViewTeamOnboarding);

  const effectiveScope = membership.role === "MANAGER" ? "team" : scope;
  const pageSize = ONBOARDING_PAGE_SIZE;

  let employeeIds: string[] | undefined;
  if (effectiveScope === "team") {
    const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
    employeeIds = viewerEmployeeId ? await getDirectReportEmployeeIds(membership.organizationId, viewerEmployeeId) : [];
  }

  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (employeeIds && employeeIds.length === 0) {
    return { success: true, data: { items: [], totalCount: 0, pageSize } };
  }

  let query = supabase
    .from("employee_onboarding_tasks")
    .select("*", { count: "exact" })
    .eq("organization_id", membership.organizationId);

  if (employeeIds) query = query.in("employee_id", employeeIds);
  if (filters.status && filters.status.length > 0) query = query.in("status", filters.status);

  query = query.order("due_date", { ascending: true, nullsFirst: false }).range(from, to);

  const { data, count, error } = await query.overrideTypes<EmployeeOnboardingTaskRow[], { merge: false }>();

  if (error || !data) {
    return { success: false, message: "Could not load onboarding tasks. Please try again." };
  }

  const items = await toTaskListItems(supabase, data, membership.organizationId);

  return { success: true, data: { items, totalCount: count ?? 0, pageSize } };
}

export async function updateOnboardingTaskProgressAction(taskId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = updateOnboardingTaskProgressSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  const supabase = await createSupabaseServerClient();

  const isCompleting = parsed.data.status === "COMPLETED";

  const progressPercent = isCompleting ? 100 : parsed.data.progressPercent;

  const { data: before, error: beforeError } = await supabase
    .from("employee_onboarding_tasks")
    .select("status, progress_percent, progress_note")
    .eq("id", taskId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Onboarding task not found." };
  }

  const { error } = await supabase
    .from("employee_onboarding_tasks")
    .update({
      status: parsed.data.status,
      progress_percent: progressPercent,
      progress_note: parsed.data.progressNote,
      completed_at: isCompleting ? new Date().toISOString() : null,
      completed_by: isCompleting ? viewerEmployeeId : null,
    })
    .eq("id", taskId)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update this task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee_onboarding_task.update_progress",
    entityType: "employee_onboarding_task",
    entityId: taskId,
    beforeValues: before,
    afterValues: { status: parsed.data.status, progress_percent: progressPercent, progress_note: parsed.data.progressNote },
  });

  revalidatePath(ONBOARDING_PATH);

  return { success: true };
}

export async function getOnboardingProjectsProgressAction(
  scope: "team" | "all",
): Promise<ActionResult<OnboardingProjectProgressListItem[]>> {
  const { user, membership } = await requirePermission(canViewTeamOnboarding);

  const effectiveScope = membership.role === "MANAGER" ? "team" : scope;

  let employeeIds: string[] | undefined;
  if (effectiveScope === "team") {
    const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
    employeeIds = viewerEmployeeId ? await getDirectReportEmployeeIds(membership.organizationId, viewerEmployeeId) : [];
  }

  if (employeeIds && employeeIds.length === 0) {
    return { success: true, data: [] };
  }

  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("employee_onboarding_tasks")
    .select("employee_id, status, progress_percent, source_template_id, source_template_name")
    .eq("organization_id", membership.organizationId);

  if (employeeIds) query = query.in("employee_id", employeeIds);

  const { data, error } = await query.overrideTypes<
    {
      employee_id: string;
      status: string;
      progress_percent: number;
      source_template_id: string | null;
      source_template_name: string | null;
    }[],
    { merge: false }
  >();

  if (error) {
    return { success: false, message: "Could not load onboarding progress. Please try again." };
  }

  const employeeTotalsByProject = new Map<
    string,
    { name: string; totals: Map<string, { total: number; completed: number; progressSum: number }> }
  >();

  for (const row of data ?? []) {
    const projectKey = row.source_template_id ?? "__unassigned__";
    const projectName = row.source_template_name ?? "Unassigned tasks";

    let project = employeeTotalsByProject.get(projectKey);
    if (!project) {
      project = { name: projectName, totals: new Map() };
      employeeTotalsByProject.set(projectKey, project);
    }

    const entry = project.totals.get(row.employee_id) ?? { total: 0, completed: 0, progressSum: 0 };
    entry.total += 1;
    if (row.status === "COMPLETED") entry.completed += 1;
    entry.progressSum += effectiveProgress(row);
    project.totals.set(row.employee_id, entry);
  }

  const allEmployeeIds = [...new Set([...employeeTotalsByProject.values()].flatMap((p) => [...p.totals.keys()]))];
  const employeeNames = await lookupEmployeeNames(supabase, allEmployeeIds, membership.organizationId);

  const projects = [...employeeTotalsByProject.entries()].map(([projectKey, project]) => {
    const employees = [...project.totals.entries()]
      .map(([employeeId, { total, completed, progressSum }]) => {
        const employee = employeeNames.get(employeeId);
        return {
          employeeId,
          employeeName: employee?.name ?? "Unknown",
          employeeAvatarUrl: getAvatarUrl(supabase, employee?.avatarPath ?? null),
          totalTasks: total,
          completedTasks: completed,
          percentComplete: total > 0 ? Math.round(progressSum / total) : 0,
        };
      })
      // Employees furthest behind surface first — the useful triage
      // order for Admin/HR/Manager scanning this list.
      .sort((a, b) => a.percentComplete - b.percentComplete);

    const totalTasks = employees.reduce((sum, e) => sum + e.totalTasks, 0);
    const completedTasks = employees.reduce((sum, e) => sum + e.completedTasks, 0);
    const projectProgressSum = [...project.totals.values()].reduce((sum, e) => sum + e.progressSum, 0);

    return {
      templateId: projectKey === "__unassigned__" ? null : projectKey,
      templateName: project.name,
      totalEmployees: employees.length,
      totalTasks,
      completedTasks,
      percentComplete: totalTasks > 0 ? Math.round(projectProgressSum / totalTasks) : 0,
      employees,
    };
  });

  projects.sort((a, b) => a.percentComplete - b.percentComplete);

  return { success: true, data: projects };
}

export async function getEmployeeOnboardingTrendAction(
  employeeId: string,
): Promise<ActionResult<OnboardingCompletionTrendPoint[]>> {
  const { membership } = await requirePermission(canViewTeamOnboarding);

  const supabase = await createSupabaseServerClient();
  const timezone = await getOrganizationTimezone(membership.organizationId);

  const windowStart = new Date();
  windowStart.setUTCDate(windowStart.getUTCDate() - (TREND_WINDOW_DAYS - 1));

  const { data, error } = await supabase
    .from("employee_onboarding_tasks")
    .select("completed_at")
    .eq("organization_id", membership.organizationId)
    .eq("employee_id", employeeId)
    .not("completed_at", "is", null)
    .gte("completed_at", windowStart.toISOString())
    .overrideTypes<{ completed_at: string }[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load the completion trend. Please try again." };
  }

  const countsByDate = new Map<string, number>();
  for (const row of data ?? []) {
    const date = zonedDateFromIso(row.completed_at, timezone);
    countsByDate.set(date, (countsByDate.get(date) ?? 0) + 1);
  }

  const points: OnboardingCompletionTrendPoint[] = [];
  for (let i = 0; i < TREND_WINDOW_DAYS; i++) {
    const day = new Date(windowStart);
    day.setUTCDate(day.getUTCDate() + i);
    const date = zonedDateFromIso(day.toISOString(), timezone);
    points.push({ date, completedCount: countsByDate.get(date) ?? 0 });
  }

  return { success: true, data: points };
}
