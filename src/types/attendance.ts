import type { AttendanceSource, AttendanceStatus, OrganizationRole } from "@/enums";

export interface AttendanceEntryRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  attendance_date: string;
  clock_in_at: string | null;
  clock_out_at: string | null;
  total_minutes: number | null;
  status: AttendanceStatus;
  source: AttendanceSource;
  notes: string | null;
  edited_by: string | null;
  edit_reason: string | null;
  created_at: string;
  updated_at: string;
}

export type AttendanceEntryInsert = Partial<AttendanceEntryRow>;
export type AttendanceEntryUpdate = Partial<AttendanceEntryRow>;

export interface AttendanceEntryListItem {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  departmentName: string | null;
  attendanceDate: string;
  clockInAt: string | null;
  clockOutAt: string | null;
  totalMinutes: number | null;
  status: AttendanceStatus;
  source: AttendanceSource;
  notes: string | null;
  editedByName: string | null;
  editReason: string | null;
}

export interface AttendanceEntryFilters {
  employeeIds?: string[];
  status?: AttendanceStatus[];
  dateFrom?: string;
  dateTo?: string;
}

export interface AttendanceEntryPageResult {
  items: AttendanceEntryListItem[];
  totalCount: number;
  pageSize: number;
}

export interface MyAttendanceSectionProps {
  initialOpenEntry?: AttendanceEntryListItem | null;
  organizationTimezone?: string;
  initialData?: AttendanceEntryPageResult;
}

export interface DepartmentOption {
  id: string;
  name: string;
}

export interface TeamAttendanceSectionProps {
  viewerRole: OrganizationRole;
  organizationTimezone?: string;
  departments?: DepartmentOption[];
  initialData?: AttendanceEntryPageResult;
}

export interface ManualAttendanceEntryDialogProps {
  open: boolean;
  entry: AttendanceEntryListItem | null;
  organizationTimezone: string;
  onClose: () => void;
  onSaved: () => void;
}
