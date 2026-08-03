import type { EmployeeListItem } from "@/types/employee";
import type { LeaveBalanceListItem } from "@/types/leave";

export interface HeadcountReportFilters {
  departmentId?: string;
  locationId?: string;
  joinDateFrom?: string;
  joinDateTo?: string;
}

export interface LeaveBalanceReportFilters {
  departmentId?: string;
  locationId?: string;
  year: number;
}

export interface AttendanceSummaryReportFilters {
  departmentId?: string;
  locationId?: string;
  dateFrom: string;
  dateTo: string;
}

export interface AttendanceSummaryRow {
  employeeId: string;
  employeeName: string;
  departmentName: string | null;
  daysPresent: number;
  totalMinutes: number;
}

export type HeadcountReportRow = EmployeeListItem;
export type LeaveBalanceReportRow = LeaveBalanceListItem;
