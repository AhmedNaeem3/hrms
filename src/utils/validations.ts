import { z } from "zod";

import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  FEEDBACK_COMMENT_MAX_LENGTH,
  FEEDBACK_MAX_TAGS_PER_ENTRY,
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_RELATED_REFERENCE_MAX_LENGTH,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_STATUS_NAME_MAX_LENGTH,
  SETUP_ADMIN_TITLE_OTHER,
  SETUP_ADMIN_TITLE_PRESETS,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_EXTERNAL_LINK_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
} from "@/constants";

function nullableField<T extends z.ZodType<string, string>>(
  validator: T,
  normalize: (value: string) => string = (value) => value.trim(),
) {
  return z
    .union([z.string(), z.null()])
    .transform((value) => {
      if (value === null) return null;
      const normalized = normalize(value);
      return normalized.length > 0 ? normalized : null;
    })
    .pipe(validator.nullable());
}

const nullableText = (max: number) => nullableField(z.string().max(max));

const nullableCountryCode = nullableField(z.string().length(2, "Use a 2-letter country code"), (value) =>
  value.trim().toUpperCase(),
);

const emailField = z.string().trim().toLowerCase().pipe(z.email());

export const loginSchema = z
  .object({
    email: emailField,
    password: z.string().min(1, "Password is required"),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z
  .object({
    email: emailField,
  })
  .strict();

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const acceptInvitationSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Must be at least 2 characters")
  .max(60, "Must be 60 characters or fewer")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");

export const setupOrganizationSchema = z
  .object({
    organizationName: z.string().trim().min(1, "Organization name is required").max(200),
    organizationSlug: slugField,
    adminFirstName: z.string().trim().min(1, "First name is required").max(200),
    adminLastName: z.string().trim().min(1, "Last name is required").max(200),
    adminTitlePreset: z.enum(SETUP_ADMIN_TITLE_PRESETS),
    adminTitleCustom: nullableText(200),
    adminEmail: emailField,
    adminPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .strict()
  .refine((data) => data.adminPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.adminTitlePreset !== SETUP_ADMIN_TITLE_OTHER || !!data.adminTitleCustom, {
    message: "Enter a title",
    path: ["adminTitleCustom"],
  });

export type SetupOrganizationInput = z.output<typeof setupOrganizationSchema>;
export type SetupOrganizationFormValues = z.input<typeof setupOrganizationSchema>;

const nullableEmail = nullableField(z.email(), (value) => value.trim().toLowerCase());

const expiryDaysField = z
  .union([z.string(), z.number()])
  .transform((value) => (typeof value === "number" ? value : Number(value.trim())))
  .pipe(z.number().int().min(1, "Must be at least 1 day").max(90, "Must be 90 days or fewer"));

export const createSetupInvitationSchema = z
  .object({
    organizationNameHint: nullableText(200),
    emailHint: nullableEmail,
    expiryDays: expiryDaysField,
  })
  .strict();

export type CreateSetupInvitationInput = z.output<typeof createSetupInvitationSchema>;
export type CreateSetupInvitationFormValues = z.input<typeof createSetupInvitationSchema>;

export const signupRequestSchema = z
  .object({
    organizationName: z.string().trim().min(1, "Company name is required").max(200),
    requesterFirstName: z.string().trim().min(1, "First name is required").max(100),
    requesterLastName: z.string().trim().min(1, "Last name is required").max(100),
    requesterEmail: emailField,
  })
  .strict();

export type SignupRequestInput = z.output<typeof signupRequestSchema>;
export type SignupRequestFormValues = z.input<typeof signupRequestSchema>;

const nullableUrl = nullableField(z.url());

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const nullableTime = nullableField(z.string().regex(timeRegex, "Use HH:MM format"));

export const companySettingsSchema = z
  .object({
    name: z.string().trim().min(1, "Company name is required").max(200),
    email: nullableEmail,
    phone: nullableText(50),
    website: nullableUrl,
    countryCode: nullableCountryCode,
    timezone: z.string().trim().min(1, "Timezone is required"),
    workingDays: z
      .array(z.number().int().min(1).max(7))
      .min(1, "Select at least one working day"),
    defaultStartTime: nullableTime,
    defaultEndTime: nullableTime,
  })
  .strict()
  .refine(
    (data) => {
      if (data.defaultStartTime && data.defaultEndTime) {
        return data.defaultEndTime > data.defaultStartTime;
      }
      return true;
    },
    { message: "End time must be after start time", path: ["defaultEndTime"] },
  );

export type CompanySettingsInput = z.output<typeof companySettingsSchema>;
export type CompanySettingsFormValues = z.input<typeof companySettingsSchema>;

export const departmentSchema = z
  .object({
    name: z.string().trim().min(1, "Department name is required").max(200),
    code: nullableText(20),
    description: nullableText(1000),
  })
  .strict();

export type DepartmentInput = z.output<typeof departmentSchema>;
export type DepartmentFormValues = z.input<typeof departmentSchema>;

export const jobTitleSchema = z
  .object({
    name: z.string().trim().min(1, "Job title is required").max(200),
    description: nullableText(1000),
  })
  .strict();

export type JobTitleInput = z.output<typeof jobTitleSchema>;
export type JobTitleFormValues = z.input<typeof jobTitleSchema>;

export const locationSchema = z
  .object({
    name: z.string().trim().min(1, "Location name is required").max(200),
    address: nullableText(500),
    city: nullableText(200),
    countryCode: nullableCountryCode,
    timezone: nullableText(100),
  })
  .strict();

export type LocationInput = z.output<typeof locationSchema>;
export type LocationFormValues = z.input<typeof locationSchema>;

const nullableDate = nullableField(z.iso.date());

const nullableUuid = nullableField(z.uuid());

const nullableSalary = z
  .union([z.string(), z.number(), z.null()])
  .transform((value) => {
    if (value === null) return null;
    if (typeof value === "number") return value;
    const trimmed = value.trim();
    return trimmed.length > 0 ? Number(trimmed) : null;
  })
  .pipe(z.number().nonnegative("Salary must be zero or greater").nullable());

export const employeePersonalAdminSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(200),
    lastName: z.string().trim().min(1, "Last name is required").max(200),
    preferredName: nullableText(200),
    workEmail: emailField,
    workPhone: nullableText(50),
    personalEmail: nullableEmail,
    personalPhone: nullableText(50),
    dateOfBirth: nullableDate,
    addressLine1: nullableText(200),
    addressLine2: nullableText(200),
    city: nullableText(200),
    region: nullableText(200),
    postalCode: nullableText(20),
    countryCode: nullableCountryCode,
    emergencyContactName: nullableText(200),
    emergencyContactRelationship: nullableText(100),
    emergencyContactPhone: nullableText(50),
  })
  .strict();

export type EmployeePersonalAdminInput = z.output<typeof employeePersonalAdminSchema>;
export type EmployeePersonalAdminFormValues = z.input<typeof employeePersonalAdminSchema>;

export const employeePersonalSelfSchema = employeePersonalAdminSchema.pick({
  preferredName: true,
  personalEmail: true,
  personalPhone: true,
  dateOfBirth: true,
  addressLine1: true,
  addressLine2: true,
  city: true,
  region: true,
  postalCode: true,
  countryCode: true,
  emergencyContactName: true,
  emergencyContactRelationship: true,
  emergencyContactPhone: true,
});

export type EmployeePersonalSelfInput = z.output<typeof employeePersonalSelfSchema>;
export type EmployeePersonalSelfFormValues = z.input<typeof employeePersonalSelfSchema>;

const employeeEmploymentObjectSchema = z
  .object({
    employeeNumber: z.string().trim().min(1, "Employee number is required").max(50),
    departmentId: nullableUuid,
    jobTitleId: nullableUuid,
    managerEmployeeId: nullableUuid,
    locationId: nullableUuid,
    employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN", "TEMPORARY"]),
    employmentStatus: z.enum(["INVITED", "ONBOARDING", "ACTIVE", "INACTIVE", "TERMINATED"]),
    joinDate: z.iso.date("Join date is required"),
    probationEndDate: nullableDate,
    terminationDate: nullableDate,
    salary: nullableSalary,
  })
  .strict();

function isProbationEndDateValid(data: { probationEndDate: string | null; joinDate: string }) {
  return !data.probationEndDate || data.probationEndDate >= data.joinDate;
}

function isTerminationDateValid(data: { terminationDate: string | null; joinDate: string }) {
  return !data.terminationDate || data.terminationDate >= data.joinDate;
}

export const employeeEmploymentSchema = employeeEmploymentObjectSchema
  .refine(isProbationEndDateValid, {
    message: "Probation end date must be on or after the join date",
    path: ["probationEndDate"],
  })
  .refine(isTerminationDateValid, {
    message: "Termination date must be on or after the join date",
    path: ["terminationDate"],
  });

export type EmployeeEmploymentInput = z.output<typeof employeeEmploymentSchema>;
export type EmployeeEmploymentFormValues = z.input<typeof employeeEmploymentSchema>;

export const createEmployeeSchema = employeePersonalAdminSchema
  .extend(employeeEmploymentObjectSchema.shape)
  .strict()
  .refine(isProbationEndDateValid, {
    message: "Probation end date must be on or after the join date",
    path: ["probationEndDate"],
  })
  .refine(isTerminationDateValid, {
    message: "Termination date must be on or after the join date",
    path: ["terminationDate"],
  });

export type CreateEmployeeInput = z.output<typeof createEmployeeSchema>;
export type CreateEmployeeFormValues = z.input<typeof createEmployeeSchema>;

export const inviteEmployeeSchema = z
  .object({
    intendedRole: z.enum(["ADMIN", "HR", "MANAGER", "EMPLOYEE"]),
    emailTarget: z.enum(["work", "personal"]),
  })
  .strict();

export type InviteEmployeeInput = z.output<typeof inviteEmployeeSchema>;
export type InviteEmployeeFormValues = z.input<typeof inviteEmployeeSchema>;

export const leaveTypeSchema = z
  .object({
    name: z.string().trim().min(1, "Leave type name is required").max(200),
    description: nullableText(1000),
    color: nullableText(20),
    defaultAnnualAllowance: z.number().nonnegative("Must be zero or greater"),
    isPaid: z.boolean(),
    requiresApproval: z.boolean(),
    allowNegativeBalance: z.boolean(),
  })
  .strict();

export type LeaveTypeInput = z.output<typeof leaveTypeSchema>;
export type LeaveTypeFormValues = z.input<typeof leaveTypeSchema>;

export const leaveBalanceAdjustSchema = z
  .object({
    employeeId: z.uuid("Select an employee"),
    leaveTypeId: z.uuid("Select a leave type"),
    year: z.number().int().min(2000).max(2100),
    allocatedDays: z.number().nonnegative("Must be zero or greater"),
    adjustmentDays: z.number(),
  })
  .strict();

export type LeaveBalanceAdjustInput = z.output<typeof leaveBalanceAdjustSchema>;
export type LeaveBalanceAdjustFormValues = z.input<typeof leaveBalanceAdjustSchema>;

export const createLeaveRequestSchema = z
  .object({
    leaveTypeId: z.uuid("Select a leave type"),
    startDate: z.iso.date("Start date is required"),
    endDate: z.iso.date("End date is required"),
    reason: nullableText(1000),
  })
  .strict()
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

export type CreateLeaveRequestInput = z.output<typeof createLeaveRequestSchema>;
export type CreateLeaveRequestFormValues = z.input<typeof createLeaveRequestSchema>;

export const rejectLeaveRequestSchema = z
  .object({
    comment: nullableText(1000),
  })
  .strict();

export type RejectLeaveRequestInput = z.output<typeof rejectLeaveRequestSchema>;
export type RejectLeaveRequestFormValues = z.input<typeof rejectLeaveRequestSchema>;

const nullableTimeOfDay = nullableField(z.string().regex(timeRegex, "Use HH:MM format"));

export const manualAttendanceEntrySchema = z
  .object({
    employeeId: z.uuid("Select an employee"),
    attendanceDate: z.iso.date("Date is required"),
    clockInTime: z.string().regex(timeRegex, "Use HH:MM format"),
    clockOutTime: nullableTimeOfDay,
    notes: nullableText(1000),
    editReason: z.string().trim().min(1, "An edit reason is required").max(500),
  })
  .strict()
  .refine((data) => !data.clockOutTime || data.clockOutTime > data.clockInTime, {
    message: "Clock-out must be after clock-in",
    path: ["clockOutTime"],
  });

export type ManualAttendanceEntryInput = z.output<typeof manualAttendanceEntrySchema>;
export type ManualAttendanceEntryFormValues = z.input<typeof manualAttendanceEntrySchema>;

export const onboardingTemplateSchema = z
  .object({
    name: z.string().trim().min(1, "Template name is required").max(200),
    description: nullableText(1000),
  })
  .strict();

export type OnboardingTemplateInput = z.output<typeof onboardingTemplateSchema>;
export type OnboardingTemplateFormValues = z.input<typeof onboardingTemplateSchema>;

export const onboardingTemplateTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Task title is required").max(200),
    description: nullableText(1000),
    dueDayOffset: z.number().int("Must be a whole number"),
    defaultAssigneeType: z.enum(["EMPLOYEE", "MANAGER", "HR"]),
    isRequired: z.boolean(),
    sortOrder: z.number().int().nonnegative("Must be zero or greater"),
  })
  .strict();

export type OnboardingTemplateTaskInput = z.output<typeof onboardingTemplateTaskSchema>;
export type OnboardingTemplateTaskFormValues = z.input<typeof onboardingTemplateTaskSchema>;

export const updateOnboardingTaskProgressSchema = z
  .object({
    status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "SKIPPED"]),
    progressPercent: z.number().int().min(0).max(100),
    progressNote: nullableText(1000),
  })
  .strict();

export type UpdateOnboardingTaskProgressInput = z.output<typeof updateOnboardingTaskProgressSchema>;
export type UpdateOnboardingTaskProgressFormValues = z.input<typeof updateOnboardingTaskProgressSchema>;

export const documentUploadSchema = z
  .object({
    category: z.enum(["IDENTIFICATION", "CONTRACT", "CERTIFICATE", "POLICY", "OTHER"]),
    description: nullableText(1000),
  })
  .strict();

export type DocumentUploadInput = z.output<typeof documentUploadSchema>;
export type DocumentUploadFormValues = z.input<typeof documentUploadSchema>;

export const headcountReportFiltersSchema = z
  .object({
    departmentId: z.uuid().optional(),
    locationId: z.uuid().optional(),
    joinDateFrom: z.iso.date().optional(),
    joinDateTo: z.iso.date().optional(),
  })
  .strict();

export type HeadcountReportFiltersInput = z.output<typeof headcountReportFiltersSchema>;

export const leaveBalanceReportFiltersSchema = z
  .object({
    departmentId: z.uuid().optional(),
    locationId: z.uuid().optional(),
    year: z.coerce.number().int().min(2000).max(2100),
  })
  .strict();

export type LeaveBalanceReportFiltersInput = z.output<typeof leaveBalanceReportFiltersSchema>;

export const attendanceSummaryReportFiltersSchema = z
  .object({
    departmentId: z.uuid().optional(),
    locationId: z.uuid().optional(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
  })
  .strict()
  .refine((data) => data.dateTo >= data.dateFrom, {
    message: "End date must be on or after the start date",
    path: ["dateTo"],
  });

export type AttendanceSummaryReportFiltersInput = z.output<typeof attendanceSummaryReportFiltersSchema>;

const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const nullableDatetimeLocal = nullableField(z.string().regex(datetimeLocalRegex, "Use a valid date and time"));

function hasVisibleHtmlContent(value: string): boolean {
  const textOnly = value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
  return textOnly.length > 0 || /<img\b/i.test(value);
}

export const announcementSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    body: z
      .string()
      .trim()
      .max(ANNOUNCEMENT_BODY_MAX_LENGTH)
      .refine(hasVisibleHtmlContent, { message: "Announcement body is required" }),
    visibilityScope: z.enum(["ORGANIZATION", "DEPARTMENT", "LOCATION"]),
    departmentId: nullableUuid,
    locationId: nullableUuid,
    expiresAt: nullableDatetimeLocal,
  })
  .strict()
  .refine((data) => data.visibilityScope !== "DEPARTMENT" || data.departmentId !== null, {
    message: "Select a department for department-scoped announcements",
    path: ["departmentId"],
  })
  .refine((data) => data.visibilityScope !== "LOCATION" || data.locationId !== null, {
    message: "Select a location for location-scoped announcements",
    path: ["locationId"],
  });

export type AnnouncementInput = z.output<typeof announcementSchema>;
export type AnnouncementFormValues = z.input<typeof announcementSchema>;

export const feedbackTagSchema = z
  .object({
    name: z.string().trim().min(1, "Tag name is required").max(100),
  })
  .strict();

export type FeedbackTagInput = z.output<typeof feedbackTagSchema>;
export type FeedbackTagFormValues = z.input<typeof feedbackTagSchema>;

export const createFeedbackEntrySchema = z
  .object({
    toEmployeeId: z.uuid("Select a recipient"),
    feedbackType: z.enum(["RECOGNITION", "CONSTRUCTIVE", "GENERAL"]),
    visibility: z.enum(["PUBLIC", "PRIVATE", "MANAGER_ONLY"]),
    tagIds: z.array(z.uuid()).max(FEEDBACK_MAX_TAGS_PER_ENTRY, `Select up to ${FEEDBACK_MAX_TAGS_PER_ENTRY} tags`),
    messageBody: z
      .string()
      .trim()
      .max(FEEDBACK_MESSAGE_MAX_LENGTH)
      .refine(hasVisibleHtmlContent, { message: "Feedback message is required" }),
    relatedReference: nullableText(FEEDBACK_RELATED_REFERENCE_MAX_LENGTH),
  })
  .strict();

export type CreateFeedbackEntryInput = z.output<typeof createFeedbackEntrySchema>;
export type CreateFeedbackEntryFormValues = z.input<typeof createFeedbackEntrySchema>;

export const updateFeedbackEntrySchema = z
  .object({
    tagIds: z.array(z.uuid()).max(FEEDBACK_MAX_TAGS_PER_ENTRY, `Select up to ${FEEDBACK_MAX_TAGS_PER_ENTRY} tags`),
    messageBody: z
      .string()
      .trim()
      .max(FEEDBACK_MESSAGE_MAX_LENGTH)
      .refine(hasVisibleHtmlContent, { message: "Feedback message is required" }),
    relatedReference: nullableText(FEEDBACK_RELATED_REFERENCE_MAX_LENGTH),
  })
  .strict();

export type UpdateFeedbackEntryInput = z.output<typeof updateFeedbackEntrySchema>;
export type UpdateFeedbackEntryFormValues = z.input<typeof updateFeedbackEntrySchema>;

export const feedbackCommentSchema = z
  .object({
    body: z.string().trim().min(1, "Comment cannot be empty").max(FEEDBACK_COMMENT_MAX_LENGTH),
    parentCommentId: nullableUuid,
  })
  .strict();

export type FeedbackCommentInput = z.output<typeof feedbackCommentSchema>;
export type FeedbackCommentFormValues = z.input<typeof feedbackCommentSchema>;

export const updateFeedbackCommentSchema = z
  .object({
    body: z.string().trim().min(1, "Comment cannot be empty").max(FEEDBACK_COMMENT_MAX_LENGTH),
  })
  .strict();

export type UpdateFeedbackCommentInput = z.output<typeof updateFeedbackCommentSchema>;
export type UpdateFeedbackCommentFormValues = z.input<typeof updateFeedbackCommentSchema>;

export const feedbackModerationReasonSchema = z
  .object({
    reason: z.string().trim().min(1, "A reason is required").max(500),
  })
  .strict();

export type FeedbackModerationReasonInput = z.output<typeof feedbackModerationReasonSchema>;
export type FeedbackModerationReasonFormValues = z.input<typeof feedbackModerationReasonSchema>;

const nullableTaskLink = nullableField(z.url().max(TASK_EXTERNAL_LINK_MAX_LENGTH, "Link is too long"));

export const projectStatusSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1, "Status name is required").max(PROJECT_STATUS_NAME_MAX_LENGTH),
    color: z.enum(["success", "warning", "danger", "info", "neutral"]),
    sortOrder: z.number().int().min(0),
    isDefault: z.boolean(),
    isTerminal: z.boolean(),
    notifyManagerOnEnter: z.boolean(),
  })
  .strict();

export const projectStatusListSchema = z
  .array(projectStatusSchema)
  .min(1, "At least one status column is required")
  .refine((statuses) => statuses.filter((status) => status.isDefault).length === 1, {
    message: "Exactly one status column must be marked as default",
  });

export type ProjectStatusInput = z.output<typeof projectStatusSchema>;
export type ProjectStatusListInput = z.output<typeof projectStatusListSchema>;

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(2, "Project name is required").max(PROJECT_NAME_MAX_LENGTH),
    description: nullableText(PROJECT_DESCRIPTION_MAX_LENGTH),
    ownerEmployeeId: nullableUuid,
    statuses: projectStatusListSchema,
    memberEmployeeIds: z.array(z.uuid()).max(200, "Select up to 200 members"),
  })
  .strict();

export type CreateProjectInput = z.output<typeof createProjectSchema>;
export type CreateProjectFormValues = z.input<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2, "Project name is required").max(PROJECT_NAME_MAX_LENGTH),
    description: nullableText(PROJECT_DESCRIPTION_MAX_LENGTH),
    ownerEmployeeId: nullableUuid,
    status: z.enum(["ACTIVE", "ARCHIVED"]),
  })
  .strict();

export type UpdateProjectInput = z.output<typeof updateProjectSchema>;
export type UpdateProjectFormValues = z.input<typeof updateProjectSchema>;

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(2, "Task title is required").max(TASK_TITLE_MAX_LENGTH),
    description: nullableText(TASK_DESCRIPTION_MAX_LENGTH),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
    dueDate: nullableDate,
    externalLink: nullableTaskLink,
    statusId: z.uuid("Select a status column"),
    assigneeEmployeeIds: z.array(z.uuid()).max(50, "Select up to 50 assignees"),
  })
  .strict();

export type CreateTaskInput = z.output<typeof createTaskSchema>;
export type CreateTaskFormValues = z.input<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2, "Task title is required").max(TASK_TITLE_MAX_LENGTH),
    description: nullableText(TASK_DESCRIPTION_MAX_LENGTH),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
    dueDate: nullableDate,
    externalLink: nullableTaskLink,
  })
  .strict();

export type UpdateTaskInput = z.output<typeof updateTaskSchema>;
export type UpdateTaskFormValues = z.input<typeof updateTaskSchema>;

export const moveTaskStatusSchema = z
  .object({
    taskId: z.uuid(),
    newStatusId: z.uuid(),
    newSortOrder: z.number(),
  })
  .strict();
