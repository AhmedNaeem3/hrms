import type {
  AnnouncementScope,
  AnnouncementStatus,
  AttendanceStatus,
  DocumentCategory,
  EmploymentStatus,
  EmploymentType,
  FeedbackType,
  FeedbackVisibility,
  LeaveRequestStatus,
  OnboardingTaskStatus,
  StatusTone,
  TaskPriority,
} from "@/enums";

export const ACCEPTED_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const;

export const ACCEPTED_LOGO_ACCEPT_ATTR = ACCEPTED_LOGO_MIME_TYPES.join(",");

export const MAX_LOGO_FILE_BYTES = 2 * 1024 * 1024;

export const ACCEPTED_AVATAR_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const ACCEPTED_AVATAR_ACCEPT_ATTR = ACCEPTED_AVATAR_MIME_TYPES.join(",");

export const MAX_AVATAR_FILE_BYTES = 2 * 1024 * 1024;

export const PEOPLE_PAGE_SIZE = 20;

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERN: "Intern",
  TEMPORARY: "Temporary",
};

export const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> = {
  INVITED: "Invited",
  ONBOARDING: "Onboarding",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  TERMINATED: "Terminated",
};

export const EMPLOYMENT_STATUS_TONE: Record<EmploymentStatus, StatusTone> = {
  INVITED: "neutral",
  ONBOARDING: "info",
  ACTIVE: "success",
  INACTIVE: "warning",
  TERMINATED: "danger",
};

export const LEAVE_PAGE_SIZE = 20;

export const LEAVE_REQUEST_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export const LEAVE_REQUEST_STATUS_TONE: Record<LeaveRequestStatus, StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};

export const ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export const ACCEPTED_LEAVE_ATTACHMENT_ACCEPT_ATTR = ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES.join(",");

export const MAX_LEAVE_ATTACHMENT_FILE_BYTES = 5 * 1024 * 1024;

export const LEAVE_ATTACHMENT_SIGNED_URL_EXPIRY_SECONDS = 300;

export const ATTENDANCE_PAGE_SIZE = 20;

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  OPEN: "Open",
  COMPLETED: "Completed",
  MANUALLY_ADJUSTED: "Manually adjusted",
  MISSING_CLOCK_OUT: "Missing clock-out",
};

export const ATTENDANCE_STATUS_TONE: Record<AttendanceStatus, StatusTone> = {
  OPEN: "info",
  COMPLETED: "success",
  MANUALLY_ADJUSTED: "warning",
  MISSING_CLOCK_OUT: "danger",
};

export const ONBOARDING_TASK_STATUS_LABELS: Record<OnboardingTaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  SKIPPED: "Skipped",
};

export const ONBOARDING_TASK_STATUS_TONE: Record<OnboardingTaskStatus, StatusTone> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  SKIPPED: "warning",
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  IDENTIFICATION: "Identification",
  CONTRACT: "Contract",
  CERTIFICATE: "Certificate",
  POLICY: "Policy",
  OTHER: "Other",
};

export const ACCEPTED_DOCUMENT_MIME_TYPES = ["image/png", "image/jpeg", "application/pdf"] as const;

export const ACCEPTED_DOCUMENT_ACCEPT_ATTR = ACCEPTED_DOCUMENT_MIME_TYPES.join(",");

export const MAX_DOCUMENT_FILE_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_SIGNED_URL_EXPIRY_SECONDS = 300;

export const ANNOUNCEMENTS_PAGE_SIZE = 10;

export const ANNOUNCEMENTS_WIDGET_LIMIT = 5;

export const MAX_PINNED_ANNOUNCEMENTS = 5;


export const ANNOUNCEMENT_BODY_MAX_LENGTH = 50000;

export const ANNOUNCEMENT_EXCERPT_LENGTH = 160;

export const ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const ACCEPTED_ANNOUNCEMENT_IMAGE_ACCEPT_ATTR = ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES.join(",");

export const MAX_ANNOUNCEMENT_IMAGE_FILE_BYTES = 4 * 1024 * 1024;

export const ANNOUNCEMENT_STATUS_LABELS: Record<AnnouncementStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const ANNOUNCEMENT_STATUS_TONE: Record<AnnouncementStatus, StatusTone> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  ARCHIVED: "neutral",
};

export const ANNOUNCEMENT_SCOPE_LABELS: Record<AnnouncementScope, string> = {
  ORGANIZATION: "Organization",
  DEPARTMENT: "Department",
  LOCATION: "Location",
};

export const FEEDBACK_PAGE_SIZE = 10;

export const FEEDBACK_COMMENTS_PAGE_SIZE = 50;

export const FEEDBACK_EXCERPT_LENGTH = 220;

export const FEEDBACK_EDIT_WINDOW_HOURS = 24;

export const FEEDBACK_MESSAGE_MAX_LENGTH = 10000;

export const FEEDBACK_COMMENT_MAX_LENGTH = 1000;

export const FEEDBACK_RELATED_REFERENCE_MAX_LENGTH = 200;

export const FEEDBACK_MAX_TAGS_PER_ENTRY = 5;

export const NOTIFICATIONS_WIDGET_LIMIT = 8;

export const PROJECT_NAME_MAX_LENGTH = 120;

export const PROJECT_DESCRIPTION_MAX_LENGTH = 2000;

export const PROJECT_STATUS_NAME_MAX_LENGTH = 60;

export const TASK_TITLE_MAX_LENGTH = 200;

export const TASK_DESCRIPTION_MAX_LENGTH = 5000;

export const TASK_EXTERNAL_LINK_MAX_LENGTH = 500;

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const TASK_PRIORITY_TONE: Record<TaskPriority, StatusTone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  URGENT: "danger",
};

export const FEEDBACK_TYPE_LABELS: Record<FeedbackType, string> = {
  RECOGNITION: "Recognition",
  CONSTRUCTIVE: "Constructive",
  GENERAL: "General",
};

export const FEEDBACK_TYPE_DESCRIPTIONS: Record<FeedbackType, string> = {
  RECOGNITION: "Public praise for a job well done.",
  CONSTRUCTIVE: "Private, growth-focused feedback — usually manager-only.",
  GENERAL: "A general note that doesn't fit recognition or constructive feedback.",
};

export const FEEDBACK_TYPE_TONE: Record<FeedbackType, StatusTone> = {
  RECOGNITION: "success",
  CONSTRUCTIVE: "info",
  GENERAL: "neutral",
};

export const FEEDBACK_VISIBILITY_LABELS: Record<FeedbackVisibility, string> = {
  PUBLIC: "Public",
  PRIVATE: "Private",
  MANAGER_ONLY: "Manager-only",
};

export const FEEDBACK_VISIBILITY_DESCRIPTIONS: Record<FeedbackVisibility, string> = {
  PUBLIC: "Visible to everyone in the organization, in the Recognition Feed. Supports comments.",
  PRIVATE: "Visible only to you and the recipient. No comments.",
  MANAGER_ONLY: "Visible to you, the recipient, and the recipient's manager. No comments.",
};

export const SETUP_ADMIN_TITLE_OTHER = "OTHER" as const;

export const SETUP_ADMIN_TITLE_PRESETS = [
  "Founder",
  "Co-Founder",
  "CEO",
  "Managing Director",
  SETUP_ADMIN_TITLE_OTHER,
] as const;
