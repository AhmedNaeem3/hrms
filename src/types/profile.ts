import type { WeekdayNumber } from "@/enums";
import type { EmployeeDetail } from "@/types/employee";

export interface OrganizationInfo {
  name: string;
  logoUrl: string | null;
  website: string | null;
  email: string | null;
  countryCode: string | null;
  timezone: string;
  workingDays: WeekdayNumber[];
}

export interface ManagerInfo {
  id: string;
  name: string;
  avatarUrl: string | null;
  jobTitleName: string | null;
}

export interface MyProfileStats {
  leaveDaysAvailable: number;
  pendingLeaveRequestsCount: number;
  incompleteOnboardingTasksCount: number;
}

export interface MyProfileProps {
  employee: EmployeeDetail;
  organization: OrganizationInfo;
  manager: ManagerInfo | null;
  stats: MyProfileStats;
}
