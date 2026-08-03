import type { ProjectLifecycle, StatusTone, TaskPriority } from "@/enums";

export interface ProjectRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  owner_employee_id: string | null;
  status: ProjectLifecycle;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  description?: string | null;
  owner_employee_id?: string | null;
  status?: ProjectLifecycle;
  created_by: string;
  created_at?: string;
  updated_at?: string;
}

export type ProjectUpdate = Partial<ProjectInsert>;

export interface ProjectMemberRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  project_id: string;
  employee_id: string;
  added_by: string | null;
  created_at: string;
}

export type ProjectMemberInsert = Partial<ProjectMemberRow> & Pick<ProjectMemberRow, "organization_id" | "project_id" | "employee_id">;

export interface ProjectStatusRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  project_id: string;
  name: string;
  color: StatusTone;
  sort_order: number;
  is_default: boolean;
  is_terminal: boolean;
  notify_manager_on_enter: boolean;
  created_at: string;
  updated_at: string;
}

export type ProjectStatusInsert = Partial<ProjectStatusRow> & Pick<ProjectStatusRow, "organization_id" | "project_id" | "name">;
export type ProjectStatusUpdate = Partial<ProjectStatusRow>;

export interface TaskRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  project_id: string;
  status_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  due_date: string | null;
  external_link: string | null;
  sort_order: number;
  created_by: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type TaskInsert = Partial<TaskRow> & Pick<TaskRow, "organization_id" | "project_id" | "status_id" | "title" | "created_by">;
export type TaskUpdate = Partial<TaskRow>;

export interface TaskAssigneeRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  task_id: string;
  employee_id: string;
  assigned_by: string | null;
  assigned_at: string;
}

export type TaskAssigneeInsert = Partial<TaskAssigneeRow> & Pick<TaskAssigneeRow, "organization_id" | "task_id" | "employee_id">;

export interface ProjectListItem {
  id: string;
  name: string;
  description: string | null;
  ownerEmployeeId: string | null;
  ownerName: string | null;
  status: ProjectLifecycle;
  memberCount: number;
  taskCount: number;
  openTaskCount: number;
  createdAt: string;
}

export interface ProjectStatusItem {
  id: string;
  name: string;
  color: StatusTone;
  sortOrder: number;
  isDefault: boolean;
  isTerminal: boolean;
  notifyManagerOnEnter: boolean;
}

export interface ProjectMemberItem {
  employeeId: string;
  name: string;
  avatarUrl: string | null;
}

export interface TaskAssigneeItem {
  employeeId: string;
  name: string;
  avatarUrl: string | null;
}

export interface TaskListItem {
  id: string;
  projectId: string;
  statusId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  externalLink: string | null;
  sortOrder: number;
  completedAt: string | null;
  createdAt: string;
  isOverdue: boolean;
  assignees: TaskAssigneeItem[];
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  ownerEmployeeId: string | null;
  ownerName: string | null;
  status: ProjectLifecycle;
  canManage: boolean;
}

export interface ProjectBoardData {
  project: ProjectDetail;
  statuses: ProjectStatusItem[];
  tasks: TaskListItem[];
}

export interface AssignableEmployeeItem {
  id: string;
  name: string;
  avatarUrl: string | null;
  departmentName: string | null;
}
