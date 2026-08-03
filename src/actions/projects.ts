"use server";

import { revalidatePath } from "next/cache";

import { getDirectReportEmployeeIds } from "@/actions/leave";
import type { OrganizationRole } from "@/enums";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type {
  AssignableEmployeeItem,
  ProjectDetail,
  ProjectListItem,
  ProjectMemberItem,
  ProjectRow,
  ProjectStatusItem,
} from "@/types/project";
import { canAssignProjectTasks, canManageProjects, isAdminOrHr } from "@/utils/permissions";
import { createProjectSchema, projectStatusListSchema, updateProjectSchema } from "@/utils/validations";

const PROJECTS_PATH = "/projects";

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

async function resolveCanManageProject(
  supabase: SupabaseServerClient,
  role: OrganizationRole,
  employeeId: string | null,
  project: Pick<ProjectRow, "id" | "created_by">,
): Promise<boolean> {
  if (isAdminOrHr(role)) return true;
  if (role !== "MANAGER" || !employeeId) return false;
  if (project.created_by === employeeId) return true;

  const { data } = await supabase
    .from("project_members")
    .select("id")
    .eq("project_id", project.id)
    .eq("employee_id", employeeId)
    .maybeSingle();

  return Boolean(data);
}

export async function listProjectsAction(): Promise<ActionResult<ProjectListItem[]>> {
  const { membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .eq("organization_id", membership.organizationId)
    .order("created_at", { ascending: false })
    .overrideTypes<ProjectRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load projects. Please try again." };
  }
  if (!projects || projects.length === 0) {
    return { success: true, data: [] };
  }

  const ownerIds = [...new Set(projects.map((p) => p.owner_employee_id).filter((id): id is string => id !== null))];
  const [ownerNames, { data: counts }] = await Promise.all([
    lookupEmployeeNames(supabase, ownerIds, membership.organizationId),
    supabase.rpc("fn_project_summary_counts", { p_project_ids: projects.map((p) => p.id) }),
  ]);

  const countsMap = new Map((counts ?? []).map((row) => [row.project_id, row]));

  const items: ProjectListItem[] = projects.map((project) => {
    const counts = countsMap.get(project.id);
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      ownerEmployeeId: project.owner_employee_id,
      ownerName: project.owner_employee_id ? (ownerNames.get(project.owner_employee_id)?.name ?? null) : null,
      status: project.status,
      memberCount: Number(counts?.member_count ?? 0),
      taskCount: Number(counts?.task_count ?? 0),
      openTaskCount: Number(counts?.open_task_count ?? 0),
      createdAt: project.created_at,
    };
  });

  return { success: true, data: items };
}

export async function getProjectAction(projectId: string): Promise<ActionResult<ProjectDetail>> {
  const { user, membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const [{ data: project, error }, employeeId] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("organization_id", membership.organizationId)
      .maybeSingle()
      .overrideTypes<ProjectRow, { merge: false }>(),
    getCurrentEmployeeId(membership.organizationId, user.id),
  ]);

  if (error || !project) {
    return { success: false, message: "Project not found." };
  }

  const [ownerNames, canManage] = await Promise.all([
    lookupEmployeeNames(supabase, project.owner_employee_id ? [project.owner_employee_id] : [], membership.organizationId),
    resolveCanManageProject(supabase, membership.role, employeeId, project),
  ]);

  return {
    success: true,
    data: {
      id: project.id,
      name: project.name,
      description: project.description,
      ownerEmployeeId: project.owner_employee_id,
      ownerName: project.owner_employee_id ? (ownerNames.get(project.owner_employee_id)?.name ?? null) : null,
      status: project.status,
      canManage,
    },
  };
}

export async function createProjectAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requirePermission(canManageProjects);

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_create_project", {
    p_organization_id: membership.organizationId,
    p_name: parsed.data.name,
    p_description: parsed.data.description,
    p_owner_employee_id: parsed.data.ownerEmployeeId,
    p_statuses: parsed.data.statuses,
    p_member_employee_ids: parsed.data.memberEmployeeIds,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not create the project. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "project.create",
    entityType: "project",
    entityId: data.id,
    afterValues: { name: parsed.data.name, status: "ACTIVE" },
  });

  revalidatePath(PROJECTS_PATH);

  return { success: true, data: { id: data.id } };
}

export async function updateProjectAction(projectId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageProjects);

  const parsed = updateProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_update_project", {
    p_project_id: projectId,
    p_name: parsed.data.name,
    p_description: parsed.data.description,
    p_owner_employee_id: parsed.data.ownerEmployeeId,
    p_status: parsed.data.status,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not update the project. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "project.update",
    entityType: "project",
    entityId: projectId,
    afterValues: { name: parsed.data.name, status: parsed.data.status },
  });

  revalidatePath(PROJECTS_PATH);
  revalidatePath(`${PROJECTS_PATH}/${projectId}`);
  revalidatePath(`${PROJECTS_PATH}/${projectId}/settings`);

  return { success: true };
}

export async function listProjectStatusesAction(projectId: string): Promise<ActionResult<ProjectStatusItem[]>> {
  await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("project_statuses")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) {
    return { success: false, message: "Could not load status columns." };
  }

  const items: ProjectStatusItem[] = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    sortOrder: row.sort_order,
    isDefault: row.is_default,
    isTerminal: row.is_terminal,
    notifyManagerOnEnter: row.notify_manager_on_enter,
  }));

  return { success: true, data: items };
}

export async function updateProjectStatusesAction(projectId: string, input: unknown): Promise<ActionResult<ProjectStatusItem[]>> {
  const { user, membership } = await requirePermission(canManageProjects);

  const parsed = projectStatusListSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the status columns below." };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_update_project_statuses", {
    p_project_id: projectId,
    p_statuses: parsed.data,
  });

  if (error) {
    return { success: false, message: error.message || "Could not update status columns. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "project.update_statuses",
    entityType: "project",
    entityId: projectId,
    afterValues: { statuses: parsed.data.map((s) => s.name) },
  });

  revalidatePath(`${PROJECTS_PATH}/${projectId}`);
  revalidatePath(`${PROJECTS_PATH}/${projectId}/settings`);

  const items: ProjectStatusItem[] = (data ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      sortOrder: row.sort_order,
      isDefault: row.is_default,
      isTerminal: row.is_terminal,
      notifyManagerOnEnter: row.notify_manager_on_enter,
    }));

  return { success: true, data: items };
}

export async function listProjectMembersAction(projectId: string): Promise<ActionResult<ProjectMemberItem[]>> {
  const { membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("project_members")
    .select("employee_id")
    .eq("project_id", projectId)
    .overrideTypes<{ employee_id: string }[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load project members." };
  }

  const employeeIds = (data ?? []).map((row) => row.employee_id);
  const names = await lookupEmployeeNames(supabase, employeeIds, membership.organizationId);

  const items: ProjectMemberItem[] = employeeIds.map((employeeId) => ({
    employeeId,
    name: names.get(employeeId)?.name ?? "Unknown",
    avatarUrl: getAvatarUrl(supabase, names.get(employeeId)?.avatarPath ?? null),
  }));

  return { success: true, data: items };
}

export async function addProjectMemberAction(projectId: string, employeeId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAssignProjectTasks);
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("fn_add_project_member", { p_project_id: projectId, p_employee_id: employeeId });

  if (error) {
    return { success: false, message: error.message || "Could not add this member. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "project.add_member",
    entityType: "project",
    entityId: projectId,
    afterValues: { employeeId },
  });

  revalidatePath(`${PROJECTS_PATH}/${projectId}/settings`);

  return { success: true };
}

export async function removeProjectMemberAction(projectId: string, employeeId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAssignProjectTasks);
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.rpc("fn_remove_project_member", { p_project_id: projectId, p_employee_id: employeeId });

  if (error) {
    return { success: false, message: error.message || "Could not remove this member. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "project.remove_member",
    entityType: "project",
    entityId: projectId,
    beforeValues: { employeeId },
  });

  revalidatePath(`${PROJECTS_PATH}/${projectId}`);
  revalidatePath(`${PROJECTS_PATH}/${projectId}/settings`);

  return { success: true };
}

export async function getAssignableEmployeesAction(): Promise<ActionResult<AssignableEmployeeItem[]>> {
  const { user, membership } = await requirePermission(canAssignProjectTasks);
  const supabase = await createSupabaseServerClient();

  let directReportIds: string[] | null = null;
  if (membership.role === "MANAGER") {
    const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
    directReportIds = employeeId ? await getDirectReportEmployeeIds(membership.organizationId, employeeId) : [];
    if (directReportIds.length === 0) {
      return { success: true, data: [] };
    }
  }

  let query = supabase
    .from("employees")
    .select("id, first_name, last_name, avatar_path, department_id, departments!department_id(name)")
    .eq("organization_id", membership.organizationId)
    .is("deleted_at", null)
    .neq("employment_status", "TERMINATED")
    .order("first_name");

  if (directReportIds) {
    query = query.in("id", directReportIds);
  }

  const { data, error } = await query.overrideTypes<
    { id: string; first_name: string; last_name: string; avatar_path: string | null; department_id: string | null; departments: { name: string } | null }[],
    { merge: false }
  >();

  if (error) {
    return { success: false, message: "Could not load employees." };
  }

  const items: AssignableEmployeeItem[] = (data ?? []).map((row) => ({
    id: row.id,
    name: `${row.first_name} ${row.last_name}`,
    avatarUrl: getAvatarUrl(supabase, row.avatar_path),
    departmentName: row.departments?.name ?? null,
  }));

  return { success: true, data: items };
}
