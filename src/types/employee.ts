import type { EmploymentStatus, EmploymentType, OrganizationRole } from "@/enums";
import type { LeaveBalanceListItem, LeaveRequestListItem } from "@/types/leave";

export interface EmployeeRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  user_id: string | null;
  employee_number: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  avatar_path: string | null;
  work_email: string;
  work_phone: string | null;
  personal_email: string | null;
  personal_phone: string | null;
  date_of_birth: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  country_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_relationship: string | null;
  emergency_contact_phone: string | null;
  department_id: string | null;
  job_title_id: string | null;
  manager_employee_id: string | null;
  location_id: string | null;
  employment_type: EmploymentType;
  employment_status: EmploymentStatus;
  join_date: string;
  probation_end_date: string | null;
  termination_date: string | null;
  salary: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface EmployeeInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  user_id?: string | null;
  employee_number: string;
  first_name: string;
  last_name: string;
  preferred_name?: string | null;
  avatar_path?: string | null;
  work_email: string;
  work_phone?: string | null;
  personal_email?: string | null;
  personal_phone?: string | null;
  date_of_birth?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  region?: string | null;
  postal_code?: string | null;
  country_code?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_relationship?: string | null;
  emergency_contact_phone?: string | null;
  department_id?: string | null;
  job_title_id?: string | null;
  manager_employee_id?: string | null;
  location_id?: string | null;
  employment_type: EmploymentType;
  employment_status?: EmploymentStatus;
  join_date: string;
  probation_end_date?: string | null;
  termination_date?: string | null;
  salary?: number | null;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export type EmployeeUpdate = Partial<EmployeeInsert>;

export interface EmployeeListItem {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  avatarUrl: string | null;
  workEmail: string;
  departmentId: string | null;
  departmentName: string | null;
  jobTitleId: string | null;
  jobTitleName: string | null;
  managerEmployeeId: string | null;
  managerName: string | null;
  locationId: string | null;
  locationName: string | null;
  employmentType: EmploymentType;
  employmentStatus: EmploymentStatus;
  joinDate: string;
}

export interface EmployeeVisibility {
  canViewPrivate: boolean;
  canViewRestricted: boolean;
  canEditEmployment: boolean;
  canEditPersonalAdmin: boolean;
  canEditPersonalSelf: boolean;
  canAssignOnboarding: boolean;
}

export interface EmployeeDetail extends EmployeeListItem {
  visibility: EmployeeVisibility;
  hasUserAccount: boolean;
  workPhone?: string | null;
  personalEmail?: string | null;
  personalPhone?: string | null;
  dateOfBirth?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  emergencyContactName?: string | null;
  emergencyContactRelationship?: string | null;
  emergencyContactPhone?: string | null;
  probationEndDate?: string | null;
  terminationDate?: string | null;
  salary?: number | null;
}

export interface DirectoryRow {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  avatar_path: string | null;
  work_email: string;
  department_id: string | null;
  job_title_id: string | null;
  manager_employee_id: string | null;
  location_id: string | null;
  employment_type: EmployeeRow["employment_type"];
  employment_status: EmployeeRow["employment_status"];
  join_date: string;
}

export interface EmployeeFilters {
  q?: string;
  departmentId?: string;
  locationId?: string;
  managerId?: string;
  status?: EmploymentStatus;
  joinDateFrom?: string;
  joinDateTo?: string;
  sort?: "name" | "joinDate";
  dir?: "asc" | "desc";
}

export interface EmployeeSelectorOption {
  id: string;
  label: string;
  role: OrganizationRole | null;
}

export interface EmployeesPagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export interface FetchEmployeesArgs {
  targetPage: number;
  searchQuery?: string;
  departmentId?: string | null;
  locationId?: string | null;
  managerId?: string | null;
  status?: EmploymentStatus | null;
  sort: EmployeeFilters["sort"];
  dir: EmployeeFilters["dir"];
}

export interface UseEmployeesInitialData {
  items: EmployeeListItem[];
  totalCount: number;
  pageSize: number;
}

export interface PeopleDirectoryProps {
  departments: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  initialData?: UseEmployeesInitialData;
}

export interface ViewerContext {
  role: OrganizationRole;
  viewerEmployeeId: string | null;
}

export interface VisibilityTarget {
  id: string;
  managerEmployeeId: string | null;
}

export interface ApplyEmploymentStatusSideEffectsArgs {
  organizationId: string;
  employeeUserId: string | null;
  nextStatus: EmploymentStatus;
}

export interface EmployeeProfilePageProps {
  params: Promise<{ employeeId: string }>;
}

export interface EmployeeProfileTabsProps {
  employee: EmployeeDetail;
  leaveBalances: LeaveBalanceListItem[];
  leaveRequests: LeaveRequestListItem[];
  timeline: EmployeeTimelineEntry[];
  viewerEmployeeId: string | null;
  viewerRole: OrganizationRole;
  organizationTimezone: string;
}

export interface EmployeeEmploymentFormDialogProps {
  open: boolean;
  employee: EmployeeDetail;
  onClose: () => void;
  onSaved: () => void;
}

export interface EmployeeProfileActionsProps {
  employee: EmployeeDetail;
}

export interface EmployeeDirectoryTableProps {
  employees: EmployeeListItem[];
  isLoading?: boolean;
}

export interface EmployeePersonalFormDialogProps {
  open: boolean;
  employee: EmployeeDetail;
  variant: "admin" | "self";
  onClose: () => void;
  onSaved: () => void;
}

export interface EmployeePersonalDialogVariantProps {
  open: boolean;
  employee: EmployeeDetail;
  onClose: () => void;
  onSaved: () => void;
}

export interface EmployeeAvatarUploaderProps {
  employeeId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  onUploaded: () => void;
}

export interface EmployeeLeaveTabProps {
  balances: LeaveBalanceListItem[];
  requests: LeaveRequestListItem[];
}

export interface UseEmployeesResult {
  employees: EmployeeListItem[];
  loading: boolean;
  error: string | null;
  retry: () => void;
  page: number;
  setPage: (targetPage: number) => void;
  search: string;
  setSearch: (value: string) => void;
  pagination: EmployeesPagination;
  departmentId: string | null;
  setDepartmentId: (value: string | null) => void;
  locationId: string | null;
  setLocationId: (value: string | null) => void;
  managerId: string | null;
  managerLabel: string | null;
  setManager: (value: string | null, label: string | null) => void;
  status: EmploymentStatus | null;
  setStatus: (value: EmploymentStatus | null) => void;
  sort: EmployeeFilters["sort"];
  dir: EmployeeFilters["dir"];
  setSort: (nextSort: EmployeeFilters["sort"], nextDir: EmployeeFilters["dir"]) => void;
  handleSearch: () => void;
  handleClearSearch: () => void;
  hasSearched: boolean;
}

export interface EmployeeFilterBarProps {
  departments: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  state: UseEmployeesResult;
}

export interface OrgChartEmployee {
  id: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  avatarUrl: string | null;
  workEmail: string;
  jobTitleName: string | null;
  departmentName: string | null;
  employmentStatus: EmploymentStatus;
  managerEmployeeId: string | null;
}

export interface OrgChartNode extends OrgChartEmployee {
  children: OrgChartNode[];
}

export interface OrgChartWarnings {
  cycles: { employeeIds: string[]; names: string[] }[];
  orphanIds: string[];
}

export interface OrgChartData {
  roots: OrgChartNode[];
  warnings: OrgChartWarnings;
  totalCount: number;
}

export interface OrgChartProps {
  roots: OrgChartNode[];
  warnings: OrgChartWarnings;
  totalCount: number;
  canManageEmployees: boolean;
}

export interface OrgChartEmployeeDrawerProps {
  employee: OrgChartEmployee | null;
  onClose: () => void;
}

export interface UpcomingBirthdayEntry {
  employeeId: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  avatarUrl: string | null;
  jobTitleName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  locationId: string | null;
  locationName: string | null;
  birthMonth: number;
  birthDay: number;
  daysUntil: number;
}

export interface BirthdaysDirectoryProps {
  entries: UpcomingBirthdayEntry[];
}

export interface UpcomingBirthdaysWidgetProps {
  entries: UpcomingBirthdayEntry[];
}

export interface EmployeeTimelineEntry {
  id: string;
  type:
    | "JOINED"
    | "PLACEMENT_CHANGED"
    | "COMPENSATION_CHANGED"
    | "ONBOARDING_COMPLETED"
    | "LEAVE_TAKEN"
    | "EXIT";
  date: string;
  title: string;
  description: string | null;
}
