import type { AnnouncementInsert, AnnouncementRow, AnnouncementUpdate } from "@/types/announcement";
import type { AttendanceEntryInsert, AttendanceEntryRow, AttendanceEntryUpdate } from "@/types/attendance";
import type { AuditLogInsert, AuditLogRow, AuditLogUpdate } from "@/types/audit-log";
import type { DepartmentInsert, DepartmentRow, DepartmentUpdate } from "@/types/department";
import type { EmployeeDocumentInsert, EmployeeDocumentRow, EmployeeDocumentUpdate } from "@/types/document";
import type { EmployeeInsert, EmployeeRow, EmployeeUpdate } from "@/types/employee";
import type {
  FeedbackCommentInsert,
  FeedbackCommentRow,
  FeedbackCommentUpdate,
  FeedbackEntryInsert,
  FeedbackEntryRow,
  FeedbackEntryTagInsert,
  FeedbackEntryTagRow,
  FeedbackEntryUpdate,
  FeedbackTagInsert,
  FeedbackTagRow,
  FeedbackTagUpdate,
  FeedbackThanksInsert,
  FeedbackThanksRow,
} from "@/types/feedback";
import type { InvitationInsert, InvitationRow, InvitationUpdate } from "@/types/invitation";
import type { JobTitleInsert, JobTitleRow, JobTitleUpdate } from "@/types/job-title";
import type {
  LeaveBalanceInsert,
  LeaveBalanceRow,
  LeaveBalanceUpdate,
  LeaveRequestAttachmentInsert,
  LeaveRequestAttachmentRow,
  LeaveRequestAttachmentUpdate,
  LeaveRequestInsert,
  LeaveRequestRow,
  LeaveRequestUpdate,
  LeaveTypeInsert,
  LeaveTypeRow,
  LeaveTypeUpdate,
} from "@/types/leave";
import type { LocationInsert, LocationRow, LocationUpdate } from "@/types/location";
import type { NotificationInsert, NotificationRow, NotificationUpdate } from "@/types/notification";
import type {
  EmployeeOnboardingTaskInsert,
  EmployeeOnboardingTaskRow,
  EmployeeOnboardingTaskUpdate,
  OnboardingTemplateInsert,
  OnboardingTemplateRow,
  OnboardingTemplateTaskInsert,
  OnboardingTemplateTaskRow,
  OnboardingTemplateTaskUpdate,
  OnboardingTemplateUpdate,
} from "@/types/onboarding";
import type { OrganizationInsert, OrganizationRow, OrganizationUpdate } from "@/types/organization";
import type {
  OrganizationMembershipInsert,
  OrganizationMembershipRow,
  OrganizationMembershipUpdate,
} from "@/types/organization-membership";
import type { PlatformOwnerInsert, PlatformOwnerRow, PlatformOwnerUpdate } from "@/types/platform-owner";
import type {
  ProjectInsert,
  ProjectMemberInsert,
  ProjectMemberRow,
  ProjectRow,
  ProjectStatusInsert,
  ProjectStatusRow,
  ProjectStatusUpdate,
  ProjectUpdate,
  TaskAssigneeInsert,
  TaskAssigneeRow,
  TaskInsert,
  TaskRow,
  TaskUpdate,
} from "@/types/project";
import type { SetupInvitationInsert, SetupInvitationRow, SetupInvitationUpdate } from "@/types/setup-invitation";
import type { SignupRequestInsert, SignupRequestRow, SignupRequestUpdate } from "@/types/signup-request";
import type { UserProfileInsert, UserProfileRow, UserProfileUpdate } from "@/types/user-profile";

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: OrganizationRow;
        Insert: OrganizationInsert;
        Update: OrganizationUpdate;
        Relationships: [];
      };
      user_profiles: {
        Row: UserProfileRow;
        Insert: UserProfileInsert;
        Update: UserProfileUpdate;
        Relationships: [];
      };
      organization_memberships: {
        Row: OrganizationMembershipRow;
        Insert: OrganizationMembershipInsert;
        Update: OrganizationMembershipUpdate;
        Relationships: [];
      };
      audit_logs: {
        Row: AuditLogRow;
        Insert: AuditLogInsert;
        Update: AuditLogUpdate;
        Relationships: [];
      };
      departments: {
        Row: DepartmentRow;
        Insert: DepartmentInsert;
        Update: DepartmentUpdate;
        Relationships: [];
      };
      job_titles: {
        Row: JobTitleRow;
        Insert: JobTitleInsert;
        Update: JobTitleUpdate;
        Relationships: [];
      };
      locations: {
        Row: LocationRow;
        Insert: LocationInsert;
        Update: LocationUpdate;
        Relationships: [];
      };
      employees: {
        Row: EmployeeRow;
        Insert: EmployeeInsert;
        Update: EmployeeUpdate;
        Relationships: [];
      };
      invitations: {
        Row: InvitationRow;
        Insert: InvitationInsert;
        Update: InvitationUpdate;
        Relationships: [];
      };
      setup_invitations: {
        Row: SetupInvitationRow;
        Insert: SetupInvitationInsert;
        Update: SetupInvitationUpdate;
        Relationships: [];
      };
      platform_owners: {
        Row: PlatformOwnerRow;
        Insert: PlatformOwnerInsert;
        Update: PlatformOwnerUpdate;
        Relationships: [];
      };
      signup_requests: {
        Row: SignupRequestRow;
        Insert: SignupRequestInsert;
        Update: SignupRequestUpdate;
        Relationships: [];
      };
      leave_types: {
        Row: LeaveTypeRow;
        Insert: LeaveTypeInsert;
        Update: LeaveTypeUpdate;
        Relationships: [];
      };
      leave_balances: {
        Row: LeaveBalanceRow;
        Insert: LeaveBalanceInsert;
        Update: LeaveBalanceUpdate;
        Relationships: [];
      };
      leave_requests: {
        Row: LeaveRequestRow;
        Insert: LeaveRequestInsert;
        Update: LeaveRequestUpdate;
        Relationships: [];
      };
      leave_request_attachments: {
        Row: LeaveRequestAttachmentRow;
        Insert: LeaveRequestAttachmentInsert;
        Update: LeaveRequestAttachmentUpdate;
        Relationships: [];
      };
      attendance_entries: {
        Row: AttendanceEntryRow;
        Insert: AttendanceEntryInsert;
        Update: AttendanceEntryUpdate;
        Relationships: [];
      };
      onboarding_templates: {
        Row: OnboardingTemplateRow;
        Insert: OnboardingTemplateInsert;
        Update: OnboardingTemplateUpdate;
        Relationships: [];
      };
      onboarding_template_tasks: {
        Row: OnboardingTemplateTaskRow;
        Insert: OnboardingTemplateTaskInsert;
        Update: OnboardingTemplateTaskUpdate;
        Relationships: [];
      };
      employee_onboarding_tasks: {
        Row: EmployeeOnboardingTaskRow;
        Insert: EmployeeOnboardingTaskInsert;
        Update: EmployeeOnboardingTaskUpdate;
        Relationships: [];
      };
      employee_documents: {
        Row: EmployeeDocumentRow;
        Insert: EmployeeDocumentInsert;
        Update: EmployeeDocumentUpdate;
        Relationships: [];
      };
      announcements: {
        Row: AnnouncementRow;
        Insert: AnnouncementInsert;
        Update: AnnouncementUpdate;
        Relationships: [];
      };
      feedback_tags: {
        Row: FeedbackTagRow;
        Insert: FeedbackTagInsert;
        Update: FeedbackTagUpdate;
        Relationships: [];
      };
      feedback_entries: {
        Row: FeedbackEntryRow;
        Insert: FeedbackEntryInsert;
        Update: FeedbackEntryUpdate;
        Relationships: [];
      };
      feedback_entry_tags: {
        Row: FeedbackEntryTagRow;
        Insert: FeedbackEntryTagInsert;
        Update: Partial<FeedbackEntryTagInsert>;
        Relationships: [];
      };
      feedback_comments: {
        Row: FeedbackCommentRow;
        Insert: FeedbackCommentInsert;
        Update: FeedbackCommentUpdate;
        Relationships: [];
      };
      feedback_thanks: {
        Row: FeedbackThanksRow;
        Insert: FeedbackThanksInsert;
        Update: Partial<FeedbackThanksInsert>;
        Relationships: [];
      };
      notifications: {
        Row: NotificationRow;
        Insert: NotificationInsert;
        Update: NotificationUpdate;
        Relationships: [];
      };
      projects: {
        Row: ProjectRow;
        Insert: ProjectInsert;
        Update: ProjectUpdate;
        Relationships: [];
      };
      project_members: {
        Row: ProjectMemberRow;
        Insert: ProjectMemberInsert;
        Update: Partial<ProjectMemberInsert>;
        Relationships: [];
      };
      project_statuses: {
        Row: ProjectStatusRow;
        Insert: ProjectStatusInsert;
        Update: ProjectStatusUpdate;
        Relationships: [];
      };
      tasks: {
        Row: TaskRow;
        Insert: TaskInsert;
        Update: TaskUpdate;
        Relationships: [];
      };
      task_assignees: {
        Row: TaskAssigneeRow;
        Insert: TaskAssigneeInsert;
        Update: Partial<TaskAssigneeInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      fn_create_leave_request: {
        Args: {
          p_organization_id: string;
          p_leave_type_id: string;
          p_start_date: string;
          p_end_date: string;
          p_requested_days: number;
          p_reason?: string | null;
        };
        Returns: LeaveRequestRow;
      };
      fn_approve_leave_request: {
        Args: { p_request_id: string };
        Returns: LeaveRequestRow;
      };
      fn_reject_leave_request: {
        Args: { p_request_id: string; p_comment?: string | null };
        Returns: LeaveRequestRow;
      };
      fn_cancel_leave_request: {
        Args: { p_request_id: string };
        Returns: LeaveRequestRow;
      };
      fn_clock_in: {
        Args: { p_organization_id: string };
        Returns: AttendanceEntryRow;
      };
      fn_clock_out: {
        Args: { p_organization_id: string };
        Returns: AttendanceEntryRow;
      };
      fn_admin_upsert_attendance_entry: {
        Args: {
          p_organization_id: string;
          p_id: string | null;
          p_employee_id: string;
          p_attendance_date: string;
          p_clock_in_at: string | null;
          p_clock_out_at: string | null;
          p_notes?: string | null;
          p_edit_reason: string;
        };
        Returns: AttendanceEntryRow;
      };
      fn_assign_onboarding_template: {
        Args: { p_organization_id: string; p_employee_id: string; p_template_id: string };
        Returns: number;
      };
      fn_headcount_by_department: {
        Args: { p_organization_id: string };
        Returns: { department_id: string; department_name: string; employee_count: number }[];
      };
      fn_headcount_by_location: {
        Args: { p_organization_id: string };
        Returns: { location_id: string; location_name: string; employee_count: number }[];
      };
      fn_attendance_summary: {
        Args: {
          p_organization_id: string;
          p_date_from: string;
          p_date_to: string;
          p_employee_ids?: string[] | null;
        };
        Returns: { employee_id: string; days_present: number; total_minutes: number }[];
      };
      fn_create_feedback_comment: {
        Args: {
          p_organization_id: string;
          p_feedback_entry_id: string;
          p_parent_comment_id: string | null;
          p_body: string;
        };
        Returns: FeedbackCommentRow;
      };
      fn_feedback_engagement: {
        Args: { p_entry_ids: string[]; p_viewer_employee_id: string | null };
        Returns: { feedback_entry_id: string; comment_count: number; thanks_count: number; thanked_by_viewer: boolean }[];
      };
      fn_feedback_volume_by_type: {
        Args: { p_organization_id: string };
        Returns: { feedback_type: FeedbackEntryRow["feedback_type"]; entry_count: number }[];
      };
      fn_feedback_tag_distribution: {
        Args: { p_organization_id: string };
        Returns: { tag_id: string; tag_name: string; usage_count: number }[];
      };
      fn_feedback_top_recognized: {
        Args: { p_organization_id: string; p_limit?: number };
        Returns: { employee_id: string; recognition_count: number }[];
      };
      fn_create_project: {
        Args: {
          p_organization_id: string;
          p_name: string;
          p_description: string | null;
          p_owner_employee_id: string | null;
          p_statuses: { name: string; color: string; sortOrder: number; isDefault: boolean; isTerminal: boolean; notifyManagerOnEnter: boolean }[];
          p_member_employee_ids: string[];
        };
        Returns: ProjectRow;
      };
      fn_update_project_statuses: {
        Args: {
          p_project_id: string;
          p_statuses: {
            id?: string;
            name: string;
            color: string;
            sortOrder: number;
            isDefault: boolean;
            isTerminal: boolean;
            notifyManagerOnEnter: boolean;
          }[];
        };
        Returns: ProjectStatusRow[];
      };
      fn_update_project: {
        Args: {
          p_project_id: string;
          p_name: string;
          p_description: string | null;
          p_owner_employee_id: string | null;
          p_status: ProjectRow["status"];
        };
        Returns: ProjectRow;
      };
      fn_add_project_member: {
        Args: { p_project_id: string; p_employee_id: string };
        Returns: ProjectMemberRow;
      };
      fn_remove_project_member: {
        Args: { p_project_id: string; p_employee_id: string };
        Returns: undefined;
      };
      fn_create_task: {
        Args: {
          p_organization_id: string;
          p_project_id: string;
          p_status_id: string;
          p_title: string;
          p_description: string | null;
          p_priority: TaskRow["priority"];
          p_due_date: string | null;
          p_external_link: string | null;
          p_assignee_employee_ids: string[];
        };
        Returns: TaskRow;
      };
      fn_update_task: {
        Args: {
          p_task_id: string;
          p_title: string;
          p_description: string | null;
          p_priority: TaskRow["priority"];
          p_due_date: string | null;
          p_external_link: string | null;
        };
        Returns: TaskRow;
      };
      fn_delete_task: {
        Args: { p_task_id: string };
        Returns: undefined;
      };
      fn_assign_task: {
        Args: { p_task_id: string; p_employee_ids: string[] };
        Returns: TaskAssigneeRow[];
      };
      fn_unassign_task: {
        Args: { p_task_id: string; p_employee_id: string };
        Returns: undefined;
      };
      fn_move_task_status: {
        Args: { p_task_id: string; p_new_status_id: string; p_new_sort_order: number };
        Returns: TaskRow;
      };
      fn_project_summary_counts: {
        Args: { p_project_ids: string[] };
        Returns: { project_id: string; member_count: number; task_count: number; open_task_count: number }[];
      };
      fn_owner_organizations_overview: {
        Args: { p_limit: number; p_offset: number };
        Returns: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          employee_count: number;
          admin_count: number;
          total_count: number;
          total_employees: number;
          total_admins: number;
        }[];
      };
    };
  };
}
