import type {
  EmployeeDetail,
  EmployeeListItem,
  EmployeeRow,
  EmployeeVisibility,
  ViewerContext,
  VisibilityTarget,
} from "@/types/employee";

export function resolveEmployeeVisibility(
  viewer: ViewerContext,
  target: VisibilityTarget,
): EmployeeVisibility {
  const isPrivileged = viewer.role === "ADMIN" || viewer.role === "HR";
  const isSelf = viewer.viewerEmployeeId !== null && viewer.viewerEmployeeId === target.id;
  const isDirectManager =
    viewer.role === "MANAGER" &&
    viewer.viewerEmployeeId !== null &&
    target.managerEmployeeId === viewer.viewerEmployeeId;

  return {
    canViewPrivate: isPrivileged || isSelf || isDirectManager,
    canViewRestricted: isPrivileged || isSelf,
    canEditEmployment: isPrivileged,
    canEditPersonalAdmin: isPrivileged,
    canEditPersonalSelf: isSelf && !isPrivileged,
    canAssignOnboarding: isPrivileged || isDirectManager,
  };
}

export function maskEmployeeDetail(
  row: EmployeeRow,
  base: EmployeeListItem,
  visibility: EmployeeVisibility,
): EmployeeDetail {
  const detail: EmployeeDetail = { ...base, visibility, hasUserAccount: row.user_id !== null };

  if (visibility.canViewPrivate) {
    detail.workPhone = row.work_phone;
    detail.personalEmail = row.personal_email;
    detail.personalPhone = row.personal_phone;
    detail.dateOfBirth = row.date_of_birth;
    detail.addressLine1 = row.address_line_1;
    detail.addressLine2 = row.address_line_2;
    detail.city = row.city;
    detail.region = row.region;
    detail.postalCode = row.postal_code;
    detail.countryCode = row.country_code;
    detail.emergencyContactName = row.emergency_contact_name;
    detail.emergencyContactRelationship = row.emergency_contact_relationship;
    detail.emergencyContactPhone = row.emergency_contact_phone;
    detail.probationEndDate = row.probation_end_date;
    detail.terminationDate = row.termination_date;
  }

  if (visibility.canViewRestricted) {
    detail.salary = row.salary;
  }

  return detail;
}
