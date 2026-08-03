export type DialogTone = "default" | "danger";
export type SkeletonVariant = "text" | "card" | "table" | "list" | "comment";
export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";
export type OrganizationRole = "ADMIN" | "HR" | "MANAGER" | "EMPLOYEE";
export type MembershipStatus = "ACTIVE" | "INACTIVE";

export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Permission =
  | "manageEmployees"
  | "manageLeave"
  | "manageLeavePolicy"
  | "viewReports"
  | "accessSettings"
  | "manageAttendance"
  | "viewTeamAttendance"
  | "manageOnboardingTemplates"
  | "viewTeamOnboarding"
  | "assignOnboardingTemplate"
  | "manageAnnouncements"
  | "manageFeedbackTags"
  | "viewFeedbackAnalytics"
  | "manageProjects"
  | "viewProjects"
  | "assignProjectTasks";
export type SelectableTable = "departments" | "job_titles" | "locations";

export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERN" | "TEMPORARY";
export type EmploymentStatus = "INVITED" | "ONBOARDING" | "ACTIVE" | "INACTIVE" | "TERMINATED";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
export type SetupInvitationStatus = "PENDING" | "USED" | "EXPIRED" | "REVOKED";
export type SignupRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export type LeaveRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type AttendanceStatus = "OPEN" | "COMPLETED" | "MANUALLY_ADJUSTED" | "MISSING_CLOCK_OUT";
export type AttendanceSource = "WEB" | "ADMIN_ENTRY";

export type OnboardingTaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";
export type OnboardingAssigneeType = "EMPLOYEE" | "MANAGER" | "HR";

export type DocumentCategory = "IDENTIFICATION" | "CONTRACT" | "CERTIFICATE" | "POLICY" | "OTHER";

export type AnnouncementScope = "ORGANIZATION" | "DEPARTMENT" | "LOCATION";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type FeedbackType = "RECOGNITION" | "CONSTRUCTIVE" | "GENERAL";
export type FeedbackVisibility = "PUBLIC" | "PRIVATE" | "MANAGER_ONLY";
export type FeedbackStatus = "ACTIVE" | "ARCHIVED";
export type FeedbackCommentStatus = "ACTIVE" | "DELETED";

export type ProjectLifecycle = "ACTIVE" | "ARCHIVED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

