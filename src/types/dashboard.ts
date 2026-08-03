import type { LucideIcon } from "lucide-react";

import type { AnnouncementListItem } from "@/types/announcement";
import type { AttendanceEntryListItem } from "@/types/attendance";
import type { UpcomingBirthdayEntry } from "@/types/employee";
import type { LeaveBalanceListItem, LeaveRequestListItem, WhoIsOutEntry } from "@/types/leave";
import type { EmployeeOnboardingTaskListItem } from "@/types/onboarding";

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  href?: string;
  description?: string;
}

export interface HeadcountByDepartmentItem {
  departmentId: string;
  departmentName: string;
  employeeCount: number;
}

export interface HeadcountByLocationItem {
  locationId: string;
  locationName: string;
  employeeCount: number;
}

export interface EmployeeDashboardData {
  organizationTimezone: string;
  openAttendanceEntry: AttendanceEntryListItem | null;
  leaveBalances: LeaveBalanceListItem[];
  pendingRequestsCount: number;
  upcomingApprovedLeave: LeaveRequestListItem[];
  onboardingTasks: EmployeeOnboardingTaskListItem[];
  whoIsOut: WhoIsOutEntry[];
  recentAnnouncements: AnnouncementListItem[];
  upcomingBirthdays: UpcomingBirthdayEntry[];
}

export interface ManagerDashboardData {
  organizationTimezone: string;
  directReportCount: number;
  pendingApprovalsCount: number;
  teamMembersOutCount: number;
  teamAttendance: { clockedInToday: number; teamSize: number };
  incompleteOnboardingCount: number;
  recentAnnouncements: AnnouncementListItem[];
  upcomingBirthdays: UpcomingBirthdayEntry[];
}

export interface AdminHrDashboardData {
  organizationTimezone: string;
  activeEmployeeCount: number;
  newHiresThisMonth: number;
  employeesOutCount: number;
  pendingLeaveRequestsCount: number;
  incompleteOnboardingCount: number;
  headcountByDepartment: HeadcountByDepartmentItem[];
  headcountByLocation: HeadcountByLocationItem[];
  recentAnnouncements: AnnouncementListItem[];
  upcomingBirthdays: UpcomingBirthdayEntry[];
}

export interface EmployeeDashboardProps {
  data: EmployeeDashboardData;
}

export interface ManagerDashboardProps {
  data: ManagerDashboardData;
}

export interface AdminHrDashboardProps {
  data: AdminHrDashboardData;
}

export interface HeadcountBreakdownItem {
  id: string;
  label: string;
  count: number;
}

export type HeadcountChartView = "graph" | "table";

export interface HeadcountBreakdownChartProps {
  title: string;
  items: HeadcountBreakdownItem[];
  view: HeadcountChartView;
}
