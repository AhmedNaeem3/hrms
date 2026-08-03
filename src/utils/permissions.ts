import type { OrganizationRole, Permission } from "@/enums";

export const ALL_ORGANIZATION_ROLES: OrganizationRole[] = ["ADMIN", "HR", "MANAGER", "EMPLOYEE"];

export const ORGANIZATION_ROLE_LABELS: Record<OrganizationRole, string> = {
  ADMIN: "Admin",
  HR: "HR",
  MANAGER: "Manager",
  EMPLOYEE: "Employee",
};

const PERMISSIONS: Record<Permission, OrganizationRole[]> = {
  manageEmployees: ["ADMIN", "HR"],
  manageLeave: ["ADMIN", "HR", "MANAGER"],
  manageLeavePolicy: ["ADMIN", "HR"],
  viewReports: ["ADMIN", "HR", "MANAGER"],
  accessSettings: ["ADMIN", "HR"],
  manageAttendance: ["ADMIN", "HR"],
  viewTeamAttendance: ["ADMIN", "HR", "MANAGER"],
  manageOnboardingTemplates: ["ADMIN", "HR"],
  viewTeamOnboarding: ["ADMIN", "HR", "MANAGER"],
  assignOnboardingTemplate: ["ADMIN", "HR", "MANAGER"],
  manageAnnouncements: ["ADMIN", "HR"],
  manageFeedbackTags: ["ADMIN", "HR"],
  viewFeedbackAnalytics: ["ADMIN", "HR"],
  manageProjects: ["ADMIN", "HR", "MANAGER"],
  viewProjects: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"],
  assignProjectTasks: ["ADMIN", "MANAGER"],
};

export function hasPermission(role: OrganizationRole, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(role);
}

export function canManageEmployees(role: OrganizationRole): boolean {
  return hasPermission(role, "manageEmployees");
}

export function canManageLeave(role: OrganizationRole): boolean {
  return hasPermission(role, "manageLeave");
}

export function canManageLeavePolicy(role: OrganizationRole): boolean {
  return hasPermission(role, "manageLeavePolicy");
}

export function canViewReports(role: OrganizationRole): boolean {
  return hasPermission(role, "viewReports");
}

export function canAccessSettings(role: OrganizationRole): boolean {
  return hasPermission(role, "accessSettings");
}

export function canManageAttendance(role: OrganizationRole): boolean {
  return hasPermission(role, "manageAttendance");
}

export function canViewTeamAttendance(role: OrganizationRole): boolean {
  return hasPermission(role, "viewTeamAttendance");
}

export function canManageOnboardingTemplates(role: OrganizationRole): boolean {
  return hasPermission(role, "manageOnboardingTemplates");
}

export function canViewTeamOnboarding(role: OrganizationRole): boolean {
  return hasPermission(role, "viewTeamOnboarding");
}

export function canAssignOnboardingTemplate(role: OrganizationRole): boolean {
  return hasPermission(role, "assignOnboardingTemplate");
}

export function canManageAnnouncements(role: OrganizationRole): boolean {
  return hasPermission(role, "manageAnnouncements");
}

export function canManageFeedbackTags(role: OrganizationRole): boolean {
  return hasPermission(role, "manageFeedbackTags");
}

export function canViewFeedbackAnalytics(role: OrganizationRole): boolean {
  return hasPermission(role, "viewFeedbackAnalytics");
}

export function canManageProjects(role: OrganizationRole): boolean {
  return hasPermission(role, "manageProjects");
}

export function canViewProjects(role: OrganizationRole): boolean {
  return hasPermission(role, "viewProjects");
}

export function canAssignProjectTasks(role: OrganizationRole): boolean {
  return hasPermission(role, "assignProjectTasks");
}

export function isAdminOrHr(role: OrganizationRole): boolean {
  return role === "ADMIN" || role === "HR";
}

export function getInvitableRoles(role: OrganizationRole): OrganizationRole[] {
  if (role === "ADMIN") {
    return ALL_ORGANIZATION_ROLES;
  }
  return ALL_ORGANIZATION_ROLES.filter((invitable) => invitable !== "ADMIN");
}

export function canInviteWithRole(role: OrganizationRole, intendedRole: OrganizationRole): boolean {
  return canManageEmployees(role) && getInvitableRoles(role).includes(intendedRole);
}
