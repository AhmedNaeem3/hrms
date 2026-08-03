import type { OnboardingAssigneeType, OnboardingTaskStatus, OrganizationRole } from "@/enums";

export interface OnboardingTemplateRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OnboardingTemplateInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type OnboardingTemplateUpdate = Partial<OnboardingTemplateInsert>;

export interface OnboardingTemplateTaskRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  template_id: string;
  title: string;
  description: string | null;
  due_day_offset: number;
  default_assignee_type: OnboardingAssigneeType;
  is_required: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface OnboardingTemplateTaskInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  template_id: string;
  title: string;
  description?: string | null;
  due_day_offset?: number;
  default_assignee_type: OnboardingAssigneeType;
  is_required?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export type OnboardingTemplateTaskUpdate = Partial<OnboardingTemplateTaskInsert>;

export interface EmployeeOnboardingTaskRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  title: string;
  description: string | null;
  assignee_type: OnboardingAssigneeType;
  assignee_employee_id: string | null;
  due_date: string | null;
  status: OnboardingTaskStatus;
  completed_at: string | null;
  completed_by: string | null;
  source_template_id: string | null;
  source_template_name: string | null;
  progress_percent: number;
  progress_note: string | null;
  created_at: string;
  updated_at: string;
}

export type EmployeeOnboardingTaskInsert = Partial<EmployeeOnboardingTaskRow>;
export type EmployeeOnboardingTaskUpdate = Partial<EmployeeOnboardingTaskRow>;

export interface OnboardingTemplateListItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface OnboardingTemplateTaskListItem {
  id: string;
  templateId: string;
  title: string;
  description: string | null;
  dueDayOffset: number;
  defaultAssigneeType: OnboardingAssigneeType;
  isRequired: boolean;
  sortOrder: number;
}

export interface EmployeeOnboardingTaskListItem {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  title: string;
  description: string | null;
  assigneeType: OnboardingAssigneeType;
  assigneeEmployeeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  status: OnboardingTaskStatus;
  completedAt: string | null;
  completedByName: string | null;
  progressPercent: number;
  progressNote: string | null;
}

export interface EmployeeOnboardingTaskFilters {
  employeeIds?: string[];
  status?: OnboardingTaskStatus[];
}

export interface OnboardingTemplatesManagerProps {
  templates: OnboardingTemplateListItem[];
}

export interface OnboardingTemplateFormDialogProps {
  open: boolean;
  template: OnboardingTemplateListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export interface ManageTemplateTasksDialogProps {
  open: boolean;
  template: OnboardingTemplateListItem | null;
  onClose: () => void;
}

export interface OnboardingTemplateTaskFormDialogProps {
  open: boolean;
  templateId: string;
  task: OnboardingTemplateTaskListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export interface AssignOnboardingTemplateDialogProps {
  open: boolean;
  employeeId: string;
  onClose: () => void;
  onAssigned: () => void;
}

export interface OnboardingTaskProgressDialogProps {
  open: boolean;
  task: EmployeeOnboardingTaskListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export interface EmployeeOnboardingTabProps {
  employeeId: string;
  viewerEmployeeId: string | null;
  viewerRole: OrganizationRole;
  canAssignTemplate: boolean;
  initialTasks?: EmployeeOnboardingTaskListItem[];
}

export interface TeamOnboardingSectionProps {
  viewerRole: OrganizationRole;
  initialData?: { items: EmployeeOnboardingTaskListItem[]; totalCount: number; pageSize: number };
}

export interface EmployeeOnboardingProgressListItem {
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  totalTasks: number;
  completedTasks: number;
  percentComplete: number;
}

export interface OnboardingProjectProgressListItem {
  templateId: string | null;
  templateName: string;
  totalEmployees: number;
  totalTasks: number;
  completedTasks: number;
  percentComplete: number;
  employees: EmployeeOnboardingProgressListItem[];
}

export interface OnboardingCompletionTrendPoint {
  date: string;
  completedCount: number;
}

export interface OnboardingProjectsProgressProps {
  viewerRole: OrganizationRole;
  initialProjects?: OnboardingProjectProgressListItem[];
}

export interface OnboardingCompletionTrendChartProps {
  points: OnboardingCompletionTrendPoint[];
  isLoading?: boolean;
}

export interface EmployeeOnboardingTrendDrawerProps {
  open: boolean;
  employee: EmployeeOnboardingProgressListItem | null;
  onClose: () => void;
}
