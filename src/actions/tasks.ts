"use server";

import { revalidatePath } from "next/cache";

import { getProjectAction, listProjectStatusesAction } from "@/actions/projects";
import { recordAuditLog } from "@/lib/audit/log";
import { requireOrganizationMembership, requirePermission, requireRole } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { ProjectBoardData, TaskAssigneeItem, TaskListItem, TaskRow } from "@/types/project";
import { canAssignProjectTasks, canManageProjects } from "@/utils/permissions";
import { createTaskSchema, moveTaskStatusSchema, updateTaskSchema } from "@/utils/validations";

function projectPath(projectId: string): string {
  return `/projects/${projectId}`;
}

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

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

function toTaskListItem(row: TaskRow, terminalStatusIds: Set<string>, assignees: TaskAssigneeItem[]): TaskListItem {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: row.id,
    projectId: row.project_id,
    statusId: row.status_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.due_date,
    externalLink: row.external_link,
    sortOrder: row.sort_order,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    isOverdue: Boolean(row.due_date) && row.due_date! < today && !terminalStatusIds.has(row.status_id),
    assignees,
  };
}

export async function getTaskProjectIdAction(taskId: string): Promise<ActionResult<{ projectId: string }>> {
  await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.from("tasks").select("project_id").eq("id", taskId).maybeSingle();

  if (error || !data) {
    return { success: false, message: "Task not found." };
  }

  return { success: true, data: { projectId: data.project_id } };
}

export async function listTasksForProjectAction(projectId: string): Promise<ActionResult<ProjectBoardData>> {
  const [projectResult, statusesResult] = await Promise.all([getProjectAction(projectId), listProjectStatusesAction(projectId)]);

  if (!projectResult.success || !projectResult.data) {
    return projectResult.success ? { success: false, message: "Project not found." } : projectResult;
  }
  if (!statusesResult.success || !statusesResult.data) {
    return statusesResult.success ? { success: false, message: "Could not load status columns." } : statusesResult;
  }

  const { membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data: taskRows, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true })
    .overrideTypes<TaskRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load tasks. Please try again." };
  }

  const taskIds = (taskRows ?? []).map((row) => row.id);
  const { data: assigneeRows } =
    taskIds.length > 0
      ? await supabase
          .from("task_assignees")
          .select("task_id, employee_id")
          .in("task_id", taskIds)
          .overrideTypes<{ task_id: string; employee_id: string }[], { merge: false }>()
      : { data: [] as { task_id: string; employee_id: string }[] };

  const employeeIds = [...new Set((assigneeRows ?? []).map((row) => row.employee_id))];
  const names = await lookupEmployeeNames(supabase, employeeIds, membership.organizationId);

  const assigneesByTask = new Map<string, TaskAssigneeItem[]>();
  for (const row of assigneeRows ?? []) {
    const list = assigneesByTask.get(row.task_id) ?? [];
    list.push({
      employeeId: row.employee_id,
      name: names.get(row.employee_id)?.name ?? "Unknown",
      avatarUrl: getAvatarUrl(supabase, names.get(row.employee_id)?.avatarPath ?? null),
    });
    assigneesByTask.set(row.task_id, list);
  }

  const terminalStatusIds = new Set(statusesResult.data.filter((status) => status.isTerminal).map((status) => status.id));
  const tasks = (taskRows ?? []).map((row) => toTaskListItem(row, terminalStatusIds, assigneesByTask.get(row.id) ?? []));

  return {
    success: true,
    data: { project: projectResult.data, statuses: statusesResult.data, tasks },
  };
}

export async function createTaskAction(projectId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requirePermission(canManageProjects);

  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_create_task", {
    p_organization_id: membership.organizationId,
    p_project_id: projectId,
    p_status_id: parsed.data.statusId,
    p_title: parsed.data.title,
    p_description: parsed.data.description,
    p_priority: parsed.data.priority,
    p_due_date: parsed.data.dueDate,
    p_external_link: parsed.data.externalLink,
    p_assignee_employee_ids: parsed.data.assigneeEmployeeIds,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not create the task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.create",
    entityType: "task",
    entityId: data.id,
    afterValues: { title: parsed.data.title, statusId: parsed.data.statusId },
  });

  revalidatePath(projectPath(projectId));

  return { success: true, data: { id: data.id } };
}

export async function updateTaskAction(taskId: string, projectId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageProjects);

  const parsed = updateTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_update_task", {
    p_task_id: taskId,
    p_title: parsed.data.title,
    p_description: parsed.data.description,
    p_priority: parsed.data.priority,
    p_due_date: parsed.data.dueDate,
    p_external_link: parsed.data.externalLink,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not update the task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.update",
    entityType: "task",
    entityId: taskId,
    afterValues: { title: parsed.data.title },
  });

  revalidatePath(projectPath(projectId));

  return { success: true };
}

export async function deleteTaskAction(taskId: string, projectId: string): Promise<ActionResult> {
  const { user, membership } = await requireRole(["ADMIN", "HR"]);
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("fn_delete_task", { p_task_id: taskId });
  if (error) {
    return { success: false, message: error.message || "Could not delete the task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.delete",
    entityType: "task",
    entityId: taskId,
  });

  revalidatePath(projectPath(projectId));

  return { success: true };
}

export async function assignTaskAction(
  taskId: string,
  projectId: string,
  employeeIds: string[],
): Promise<ActionResult<TaskAssigneeItem[]>> {
  const { user, membership } = await requirePermission(canAssignProjectTasks);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_assign_task", { p_task_id: taskId, p_employee_ids: employeeIds });
  if (error) {
    return { success: false, message: error.message || "Could not assign this task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.assign",
    entityType: "task",
    entityId: taskId,
    afterValues: { employeeIds },
  });

  revalidatePath(projectPath(projectId));

  const assigneeEmployeeIds = (data ?? []).map((row) => row.employee_id);
  const names = await lookupEmployeeNames(supabase, assigneeEmployeeIds, membership.organizationId);
  const items: TaskAssigneeItem[] = assigneeEmployeeIds.map((employeeId) => ({
    employeeId,
    name: names.get(employeeId)?.name ?? "Unknown",
    avatarUrl: getAvatarUrl(supabase, names.get(employeeId)?.avatarPath ?? null),
  }));

  return { success: true, data: items };
}

export async function unassignTaskAction(taskId: string, projectId: string, employeeId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAssignProjectTasks);
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("fn_unassign_task", { p_task_id: taskId, p_employee_id: employeeId });
  if (error) {
    return { success: false, message: error.message || "Could not unassign this employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.unassign",
    entityType: "task",
    entityId: taskId,
    beforeValues: { employeeId },
  });

  revalidatePath(projectPath(projectId));

  return { success: true };
}

export interface MoveTaskStatusResult {
  id: string;
  statusId: string;
  sortOrder: number;
  completedAt: string | null;
}

export async function moveTaskStatusAction(
  taskId: string,
  projectId: string,
  newStatusId: string,
  newSortOrder: number,
): Promise<ActionResult<MoveTaskStatusResult>> {
  const parsed = moveTaskStatusSchema.safeParse({ taskId, newStatusId, newSortOrder });
  if (!parsed.success) {
    return { success: false, message: "Invalid move." };
  }

  const { user, membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_move_task_status", {
    p_task_id: taskId,
    p_new_status_id: newStatusId,
    p_new_sort_order: newSortOrder,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not move this task. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "task.move_status",
    entityType: "task",
    entityId: taskId,
    afterValues: { statusId: newStatusId },
  });

  revalidatePath(projectPath(projectId));

  return {
    success: true,
    data: { id: data.id, statusId: data.status_id, sortOrder: data.sort_order, completedAt: data.completed_at },
  };
}
