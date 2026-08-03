import type { LeaveRequestStatus, OrganizationRole, WeekdayNumber } from "@/enums";

export interface LeaveTypeRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  color: string | null;
  default_annual_allowance: number;
  is_paid: boolean;
  requires_approval: boolean;
  allow_negative_balance: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeaveTypeInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  default_annual_allowance?: number;
  is_paid?: boolean;
  requires_approval?: boolean;
  allow_negative_balance?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type LeaveTypeUpdate = Partial<LeaveTypeInsert>;

export interface LeaveBalanceRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  leave_type_id: string;
  year: number;
  allocated_days: number;
  used_days: number;
  pending_days: number;
  adjustment_days: number;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  employee_id: string;
  leave_type_id: string;
  year: number;
  allocated_days?: number;
  used_days?: number;
  pending_days?: number;
  adjustment_days?: number;
  created_at?: string;
  updated_at?: string;
}

export type LeaveBalanceUpdate = Partial<LeaveBalanceInsert>;

export interface LeaveRequestRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  requested_days: number;
  reason: string | null;
  status: LeaveRequestStatus;
  approver_employee_id: string | null;
  approver_comment: string | null;
  requested_at: string;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export type LeaveRequestInsert = Partial<LeaveRequestRow>;
export type LeaveRequestUpdate = Partial<LeaveRequestRow>;

export interface LeaveRequestAttachmentRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  leave_request_id: string;
  employee_id: string;
  original_filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface LeaveRequestAttachmentInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  leave_request_id: string;
  employee_id: string;
  original_filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  uploaded_by?: string | null;
  created_at?: string;
}

export type LeaveRequestAttachmentUpdate = Partial<LeaveRequestAttachmentInsert>;

export interface LeaveTypeListItem {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  defaultAnnualAllowance: number;
  isPaid: boolean;
  requiresApproval: boolean;
  allowNegativeBalance: boolean;
  isActive: boolean;
}

export interface LeaveBalanceListItem {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  year: number;
  allocatedDays: number;
  usedDays: number;
  pendingDays: number;
  adjustmentDays: number;
  availableDays: number;
}

export interface LeaveRequestListItem {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  leaveTypeId: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  requestedDays: number;
  reason: string | null;
  status: LeaveRequestStatus;
  approverEmployeeId: string | null;
  approverName: string | null;
  approverComment: string | null;
  requestedAt: string;
  decidedAt: string | null;
}

export interface LeaveRequestFilters {
  employeeIds?: string[];
  status?: LeaveRequestStatus[];
  startDateFrom?: string;
}

export interface LeaveRequestAttachmentListItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  uploadedByName: string;
  createdAt: string;
}

export interface LeaveRequestDetail extends LeaveRequestListItem {
  attachments: LeaveRequestAttachmentListItem[];
  managerEmployeeId: string | null;
  canDecide: boolean;
  canNotifyManager: boolean;
}

export interface WhoIsOutEntry {
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
}

export interface LeaveBalanceFigures {
  allocatedDays: number;
  adjustmentDays: number;
  usedDays: number;
  pendingDays: number;
}

export interface LeaveTypesManagerProps {
  leaveTypes: LeaveTypeRow[];
}

export interface LeaveTypeFormDialogProps {
  open: boolean;
  leaveType: LeaveTypeRow | null;
  onClose: () => void;
  onSaved: () => void;
}

export interface LeaveBalancesManagerProps {
  leaveTypes: LeaveTypeListItem[];
}

export interface LeaveBalanceFormDialogProps {
  open: boolean;
  leaveTypes: LeaveTypeListItem[];
  onClose: () => void;
  onSaved: () => void;
}

export interface NewLeaveRequestDialogProps {
  open: boolean;
  leaveTypes: LeaveTypeListItem[];
  workingDays: WeekdayNumber[];
  onClose: () => void;
  onSaved: () => void;
}

export interface NewLeaveRequestButtonProps {
  leaveTypes?: LeaveTypeListItem[];
  workingDays?: WeekdayNumber[];
}

export interface RejectLeaveRequestDialogProps {
  open: boolean;
  requestId: string | null;
  onClose: () => void;
  onRejected: () => void;
}

export interface MyLeaveBalancesProps {
  balances?: LeaveBalanceListItem[];
}

export interface LeaveRequestPageResult {
  items: LeaveRequestListItem[];
  totalCount: number;
  pageSize: number;
}

export interface MyLeaveRequestsTableProps {
  initialData?: LeaveRequestPageResult;
}

export interface LeaveApprovalQueueProps {
  viewerRole: OrganizationRole;
  initialData?: LeaveRequestPageResult;
}

export interface WhoIsOutProps {
  initialEntries?: WhoIsOutEntry[];
}

export interface LeaveRequestDetailDialogProps {
  open: boolean;
  requestId: string | null;
  onClose: () => void;
  onDecided: () => void;
}
