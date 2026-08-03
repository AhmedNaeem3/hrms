"use server";

import { revalidatePath } from "next/cache";

import { getOrganizationTimezone } from "@/actions/attendance";
import { ACCEPTED_AVATAR_MIME_TYPES, MAX_AVATAR_FILE_BYTES, PEOPLE_PAGE_SIZE } from "@/constants";
import type { OrganizationRole } from "@/enums";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { applyEmploymentStatusSideEffects } from "@/lib/employees/status-cascade";
import { buildOrgChart } from "@/lib/people/org-chart";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { optimizeAvatarImage } from "@/lib/storage/optimize-avatar";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type {
  DirectoryRow,
  EmployeeFilters,
  EmployeeListItem,
  EmployeeRow,
  EmployeeSelectorOption,
  EmployeeTimelineEntry,
  OrgChartData,
  OrgChartEmployee,
  UpcomingBirthdayEntry,
} from "@/types/employee";
import { mapUniqueViolation } from "@/utils/employee-errors";
import { todayInTimezone } from "@/utils/format-datetime";
import { canManageEmployees } from "@/utils/permissions";
import {
  createEmployeeSchema,
  employeeEmploymentSchema,
  employeePersonalAdminSchema,
  employeePersonalSelfSchema,
} from "@/utils/validations";

const PEOPLE_PATH = "/people";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const DIRECTORY_COLUMNS =
  "id, employee_number, first_name, last_name, preferred_name, avatar_path, work_email, " +
  "department_id, job_title_id, manager_employee_id, location_id, employment_type, employment_status, join_date";

function sanitizeFilename(filename: string): string {
  return filename.trim().toLowerCase().replace(/[^a-z0-9.]+/g, "-");
}

function sanitizeIlikeTerm(input: string): string {
  return input.trim().replace(/[,%_]/g, "").slice(0, 100);
}

function getAvatarUrl(supabase: SupabaseServerClient, avatarPath: string | null): string | null {
  if (!avatarPath) return null;
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(avatarPath).data.publicUrl;
}

async function lookupNames(
  supabase: SupabaseServerClient,
  table: "departments" | "job_titles" | "locations" | "leave_types",
  ids: string[],
  organizationId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from(table)
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; name: string }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, row.name);
  }
  return map;
}

async function lookupEmployeeNames(
  supabase: SupabaseServerClient,
  ids: string[],
  organizationId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from("employees")
    .select("id, first_name, last_name")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; first_name: string; last_name: string }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, `${row.first_name} ${row.last_name}`);
  }
  return map;
}

async function toListItems(
  supabase: SupabaseServerClient,
  rows: DirectoryRow[],
  organizationId: string,
): Promise<EmployeeListItem[]> {
  const departmentIds = [...new Set(rows.map((r) => r.department_id).filter((v): v is string => v !== null))];
  const jobTitleIds = [...new Set(rows.map((r) => r.job_title_id).filter((v): v is string => v !== null))];
  const locationIds = [...new Set(rows.map((r) => r.location_id).filter((v): v is string => v !== null))];
  const managerIds = [...new Set(rows.map((r) => r.manager_employee_id).filter((v): v is string => v !== null))];

  const [departmentNames, jobTitleNames, locationNames, managerNames] = await Promise.all([
    lookupNames(supabase, "departments", departmentIds, organizationId),
    lookupNames(supabase, "job_titles", jobTitleIds, organizationId),
    lookupNames(supabase, "locations", locationIds, organizationId),
    lookupEmployeeNames(supabase, managerIds, organizationId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    employeeNumber: row.employee_number,
    firstName: row.first_name,
    lastName: row.last_name,
    preferredName: row.preferred_name,
    avatarUrl: getAvatarUrl(supabase, row.avatar_path),
    workEmail: row.work_email,
    departmentId: row.department_id,
    departmentName: row.department_id ? (departmentNames.get(row.department_id) ?? null) : null,
    jobTitleId: row.job_title_id,
    jobTitleName: row.job_title_id ? (jobTitleNames.get(row.job_title_id) ?? null) : null,
    managerEmployeeId: row.manager_employee_id,
    managerName: row.manager_employee_id ? (managerNames.get(row.manager_employee_id) ?? null) : null,
    locationId: row.location_id,
    locationName: row.location_id ? (locationNames.get(row.location_id) ?? null) : null,
    employmentType: row.employment_type,
    employmentStatus: row.employment_status,
    joinDate: row.join_date,
  }));
}

function directoryRowFromEmployeeRow(row: EmployeeRow): DirectoryRow {
  return {
    id: row.id,
    employee_number: row.employee_number,
    first_name: row.first_name,
    last_name: row.last_name,
    preferred_name: row.preferred_name,
    avatar_path: row.avatar_path,
    work_email: row.work_email,
    department_id: row.department_id,
    job_title_id: row.job_title_id,
    manager_employee_id: row.manager_employee_id,
    location_id: row.location_id,
    employment_type: row.employment_type,
    employment_status: row.employment_status,
    join_date: row.join_date,
  };
}

export async function listEmployees(
  organizationId: string,
  filters: EmployeeFilters,
  page: number,
): Promise<{ items: EmployeeListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = PEOPLE_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("employees")
    .select(DIRECTORY_COLUMNS, { count: "exact" })
    .eq("organization_id", organizationId)
    .is("deleted_at", null);

  const term = filters.q ? sanitizeIlikeTerm(filters.q) : "";
  if (term) {
    query = query.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,employee_number.ilike.%${term}%,work_email.ilike.%${term}%`,
    );
  }
  if (filters.departmentId) query = query.eq("department_id", filters.departmentId);
  if (filters.locationId) query = query.eq("location_id", filters.locationId);
  if (filters.managerId) query = query.eq("manager_employee_id", filters.managerId);
  if (filters.status) query = query.eq("employment_status", filters.status);
  if (filters.joinDateFrom) query = query.gte("join_date", filters.joinDateFrom);
  if (filters.joinDateTo) query = query.lte("join_date", filters.joinDateTo);

  const sortColumn = filters.sort === "joinDate" ? "join_date" : "first_name";
  query = query.order(sortColumn, { ascending: filters.dir !== "desc" }).range(from, to);

  const { data, count, error } = await query.overrideTypes<DirectoryRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load employees.");
  }

  const items = await toListItems(supabase, data, organizationId);

  return { items, totalCount: count ?? 0, pageSize };
}

export async function listEmployeesForExport(
  organizationId: string,
  filters: EmployeeFilters,
): Promise<EmployeeListItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("employees")
    .select(DIRECTORY_COLUMNS)
    .eq("organization_id", organizationId)
    .is("deleted_at", null);

  const term = filters.q ? sanitizeIlikeTerm(filters.q) : "";
  if (term) {
    query = query.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,employee_number.ilike.%${term}%,work_email.ilike.%${term}%`,
    );
  }
  if (filters.departmentId) query = query.eq("department_id", filters.departmentId);
  if (filters.locationId) query = query.eq("location_id", filters.locationId);
  if (filters.managerId) query = query.eq("manager_employee_id", filters.managerId);
  if (filters.status) query = query.eq("employment_status", filters.status);
  if (filters.joinDateFrom) query = query.gte("join_date", filters.joinDateFrom);
  if (filters.joinDateTo) query = query.lte("join_date", filters.joinDateTo);

  const sortColumn = filters.sort === "joinDate" ? "join_date" : "first_name";
  query = query.order(sortColumn, { ascending: filters.dir !== "desc" });

  const { data, error } = await query.overrideTypes<DirectoryRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load employees.");
  }

  return toListItems(supabase, data, organizationId);
}

export async function getEmployeeDetail(
  employeeId: string,
  organizationId: string,
): Promise<{ row: EmployeeRow; listItem: EmployeeListItem } | null> {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employees")
    .select("*")
    .eq("id", employeeId)
    .eq("organization_id", organizationId)
    .is("deleted_at", null)
    .maybeSingle()
    .overrideTypes<EmployeeRow, { merge: false }>();

  if (error || !data) {
    return null;
  }

  const [listItem] = await toListItems(supabase, [directoryRowFromEmployeeRow(data)], organizationId);

  return { row: data, listItem };
}

const ORG_CHART_COLUMNS =
  "id, first_name, last_name, preferred_name, avatar_path, work_email, job_title_id, department_id, manager_employee_id, employment_status";

interface OrgChartRow {
  id: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  avatar_path: string | null;
  work_email: string;
  job_title_id: string | null;
  department_id: string | null;
  manager_employee_id: string | null;
  employment_status: EmployeeRow["employment_status"];
}

export async function getOrgChartData(organizationId: string): Promise<OrgChartData> {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employees")
    .select(ORG_CHART_COLUMNS)
    .eq("organization_id", organizationId)
    .is("deleted_at", null)
    .not("employment_status", "in", "(INACTIVE,TERMINATED)")
    .overrideTypes<OrgChartRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load the org chart.");
  }

  const jobTitleIds = [...new Set(data.map((r) => r.job_title_id).filter((v): v is string => v !== null))];
  const departmentIds = [...new Set(data.map((r) => r.department_id).filter((v): v is string => v !== null))];

  const [jobTitleNames, departmentNames] = await Promise.all([
    lookupNames(supabase, "job_titles", jobTitleIds, organizationId),
    lookupNames(supabase, "departments", departmentIds, organizationId),
  ]);

  const employees: OrgChartEmployee[] = data.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    preferredName: row.preferred_name,
    avatarUrl: getAvatarUrl(supabase, row.avatar_path),
    workEmail: row.work_email,
    jobTitleName: row.job_title_id ? (jobTitleNames.get(row.job_title_id) ?? null) : null,
    departmentName: row.department_id ? (departmentNames.get(row.department_id) ?? null) : null,
    employmentStatus: row.employment_status,
    managerEmployeeId: row.manager_employee_id,
  }));

  return buildOrgChart(employees);
}

const BIRTHDAY_COLUMNS =
  "id, first_name, last_name, preferred_name, avatar_path, job_title_id, department_id, location_id, date_of_birth";

interface BirthdayRow {
  id: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  avatar_path: string | null;
  job_title_id: string | null;
  department_id: string | null;
  location_id: string | null;
  date_of_birth: string;
}

// Only ever derives month/day from date_of_birth — the year is never read
// or returned, so this can safely be shown org-wide even though the full
// date_of_birth column (and therefore age) stays gated to
// self/direct-manager/Admin·HR everywhere else in the app.
export async function getUpcomingBirthdays(organizationId: string): Promise<UpcomingBirthdayEntry[]> {
  const supabase = await createSupabaseServerClient();

  const timezone = await getOrganizationTimezone(organizationId);
  const todayStr = todayInTimezone(timezone);
  const [todayYear, todayMonth, todayDay] = todayStr.split("-").map(Number);
  const todayUTC = Date.UTC(todayYear, todayMonth - 1, todayDay);

  const { data, error } = await supabase
    .from("employees")
    .select(BIRTHDAY_COLUMNS)
    .eq("organization_id", organizationId)
    .is("deleted_at", null)
    .not("employment_status", "in", "(INACTIVE,TERMINATED)")
    .not("date_of_birth", "is", null)
    .overrideTypes<BirthdayRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load upcoming birthdays.");
  }

  const jobTitleIds = [...new Set(data.map((r) => r.job_title_id).filter((v): v is string => v !== null))];
  const departmentIds = [...new Set(data.map((r) => r.department_id).filter((v): v is string => v !== null))];
  const locationIds = [...new Set(data.map((r) => r.location_id).filter((v): v is string => v !== null))];

  const [jobTitleNames, departmentNames, locationNames] = await Promise.all([
    lookupNames(supabase, "job_titles", jobTitleIds, organizationId),
    lookupNames(supabase, "departments", departmentIds, organizationId),
    lookupNames(supabase, "locations", locationIds, organizationId),
  ]);

  const entries: UpcomingBirthdayEntry[] = data.map((row) => {
    const [, monthStr, dayStr] = row.date_of_birth.split("-");
    const birthMonth = Number(monthStr);
    const birthDay = Number(dayStr);

    let occurrence = Date.UTC(todayYear, birthMonth - 1, birthDay);
    if (occurrence < todayUTC) {
      occurrence = Date.UTC(todayYear + 1, birthMonth - 1, birthDay);
    }
    const daysUntil = Math.round((occurrence - todayUTC) / 86_400_000);

    return {
      employeeId: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      preferredName: row.preferred_name,
      avatarUrl: getAvatarUrl(supabase, row.avatar_path),
      jobTitleName: row.job_title_id ? (jobTitleNames.get(row.job_title_id) ?? null) : null,
      departmentId: row.department_id,
      departmentName: row.department_id ? (departmentNames.get(row.department_id) ?? null) : null,
      locationId: row.location_id,
      locationName: row.location_id ? (locationNames.get(row.location_id) ?? null) : null,
      birthMonth,
      birthDay,
      daysUntil,
    };
  });

  entries.sort((a, b) => a.daysUntil - b.daysUntil);

  return entries;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function asStringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === "number" ? value : null;
}

export async function getEmployeeLifecycleTimeline(
  employeeId: string,
  organizationId: string,
  joinDate: string,
  visibility: { canViewPrivate: boolean; canViewRestricted: boolean },
): Promise<EmployeeTimelineEntry[]> {
  const supabase = await createSupabaseServerClient();

  const entries: EmployeeTimelineEntry[] = [
    { id: `joined-${employeeId}`, type: "JOINED", date: joinDate, title: "Joined the company", description: null },
  ];

  const [{ data: auditRows }, { data: onboardingTasks }, { data: leaveRows }] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("id, before_values, after_values, created_at")
      .eq("organization_id", organizationId)
      .eq("entity_type", "employee")
      .eq("entity_id", employeeId)
      .eq("action", "employee.update_employment")
      .order("created_at", { ascending: true })
      .overrideTypes<{ id: string; before_values: unknown; after_values: unknown; created_at: string }[], { merge: false }>(),
    supabase
      .from("employee_onboarding_tasks")
      .select("status, completed_at")
      .eq("organization_id", organizationId)
      .eq("assignee_employee_id", employeeId)
      .overrideTypes<{ status: string; completed_at: string | null }[], { merge: false }>(),
    visibility.canViewPrivate
      ? supabase
          .from("leave_requests")
          .select("start_date, requested_days, leave_type_id")
          .eq("organization_id", organizationId)
          .eq("employee_id", employeeId)
          .eq("status", "APPROVED")
          .overrideTypes<{ start_date: string; requested_days: number; leave_type_id: string }[], { merge: false }>()
      : Promise.resolve({ data: null }),
  ]);

  const diffs = (auditRows ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    before: asRecord(row.before_values),
    after: asRecord(row.after_values),
  }));

  const placementIds = new Set<string>();
  const employeeNameIds = new Set<string>();
  for (const diff of diffs) {
    for (const key of ["department_id", "job_title_id", "location_id"] as const) {
      const id = asStringOrNull(diff.before[key]);
      if (id) placementIds.add(id);
    }
    for (const key of ["departmentId", "jobTitleId", "locationId"] as const) {
      const id = asStringOrNull(diff.after[key]);
      if (id) placementIds.add(id);
    }
    const beforeManagerId = asStringOrNull(diff.before.manager_employee_id);
    if (beforeManagerId) employeeNameIds.add(beforeManagerId);
    const afterManagerId = asStringOrNull(diff.after.managerEmployeeId);
    if (afterManagerId) employeeNameIds.add(afterManagerId);
  }

  const [placementNames, managerNames] = await Promise.all([
    Promise.all([
      lookupNames(supabase, "departments", [...placementIds], organizationId),
      lookupNames(supabase, "job_titles", [...placementIds], organizationId),
      lookupNames(supabase, "locations", [...placementIds], organizationId),
    ]).then(([departments, jobTitles, locations]) => new Map([...departments, ...jobTitles, ...locations])),
    lookupEmployeeNames(supabase, [...employeeNameIds], organizationId),
  ]);

  const nameFor = (id: string | null) => (id ? (placementNames.get(id) ?? managerNames.get(id) ?? "Unknown") : "None");

  for (const diff of diffs) {
    const changes: string[] = [];
    if (asStringOrNull(diff.before.department_id) !== asStringOrNull(diff.after.departmentId)) {
      changes.push(`Department: ${nameFor(asStringOrNull(diff.before.department_id))} → ${nameFor(asStringOrNull(diff.after.departmentId))}`);
    }
    if (asStringOrNull(diff.before.job_title_id) !== asStringOrNull(diff.after.jobTitleId)) {
      changes.push(`Job title: ${nameFor(asStringOrNull(diff.before.job_title_id))} → ${nameFor(asStringOrNull(diff.after.jobTitleId))}`);
    }
    if (asStringOrNull(diff.before.manager_employee_id) !== asStringOrNull(diff.after.managerEmployeeId)) {
      changes.push(`Manager: ${nameFor(asStringOrNull(diff.before.manager_employee_id))} → ${nameFor(asStringOrNull(diff.after.managerEmployeeId))}`);
    }
    if (asStringOrNull(diff.before.location_id) !== asStringOrNull(diff.after.locationId)) {
      changes.push(`Location: ${nameFor(asStringOrNull(diff.before.location_id))} → ${nameFor(asStringOrNull(diff.after.locationId))}`);
    }
    if (changes.length > 0) {
      entries.push({
        id: `placement-${diff.id}`,
        type: "PLACEMENT_CHANGED",
        date: diff.createdAt,
        title: "Placement changed",
        description: changes.join(" · "),
      });
    }

    if (visibility.canViewRestricted) {
      const beforeSalary = asNumberOrNull(diff.before.salary);
      const afterSalary = asNumberOrNull(diff.after.salary);
      if (beforeSalary !== afterSalary && (beforeSalary !== null || afterSalary !== null)) {
        entries.push({
          id: `compensation-${diff.id}`,
          type: "COMPENSATION_CHANGED",
          date: diff.createdAt,
          title: "Compensation changed",
          description: `${beforeSalary !== null ? beforeSalary.toLocaleString() : "—"} → ${afterSalary !== null ? afterSalary.toLocaleString() : "—"}`,
        });
      }
    }

    if (visibility.canViewPrivate) {
      const beforeStatus = asStringOrNull(diff.before.employment_status);
      const afterStatus = asStringOrNull(diff.after.employmentStatus);
      if (afterStatus === "TERMINATED" && beforeStatus !== "TERMINATED") {
        const terminationDate = asStringOrNull(diff.after.terminationDate);
        entries.push({
          id: `exit-${diff.id}`,
          type: "EXIT",
          date: terminationDate ?? diff.createdAt,
          title: "Exit",
          description: null,
        });
      }
    }
  }

  if (onboardingTasks && onboardingTasks.length > 0 && onboardingTasks.every((t) => t.status === "COMPLETED" || t.status === "SKIPPED")) {
    const completedDates = onboardingTasks.map((t) => t.completed_at).filter((d): d is string => d !== null);
    if (completedDates.length > 0) {
      entries.push({
        id: `onboarding-${employeeId}`,
        type: "ONBOARDING_COMPLETED",
        date: completedDates.reduce((latest, date) => (date > latest ? date : latest)),
        title: "Onboarding completed",
        description: null,
      });
    }
  }

  if (visibility.canViewPrivate) {
    if (leaveRows && leaveRows.length > 0) {
      const leaveTypeIds = [...new Set(leaveRows.map((r) => r.leave_type_id))];
      const leaveTypeNames = await lookupNames(supabase, "leave_types", leaveTypeIds, organizationId);

      const groups = new Map<string, { year: string; leaveTypeId: string; days: number; latestDate: string }>();
      for (const row of leaveRows) {
        const year = row.start_date.slice(0, 4);
        const key = `${year}-${row.leave_type_id}`;
        const existing = groups.get(key);
        if (existing) {
          existing.days += row.requested_days;
          existing.latestDate = row.start_date > existing.latestDate ? row.start_date : existing.latestDate;
        } else {
          groups.set(key, { year, leaveTypeId: row.leave_type_id, days: row.requested_days, latestDate: row.start_date });
        }
      }

      for (const group of groups.values()) {
        const typeName = leaveTypeNames.get(group.leaveTypeId) ?? "leave";
        entries.push({
          id: `leave-${group.year}-${group.leaveTypeId}`,
          type: "LEAVE_TAKEN",
          date: group.latestDate,
          title: `Took ${group.days} day${group.days === 1 ? "" : "s"} of ${typeName} in ${group.year}`,
          description: null,
        });
      }
    }
  }

  return entries.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function listEmployeesAction(
  filters: EmployeeFilters,
  page: number,
): Promise<ActionResult<{ items: EmployeeListItem[]; totalCount: number; pageSize: number }>> {
  const { membership } = await requireOrganizationMembership();

  try {
    const data = await listEmployees(membership.organizationId, filters, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load employees. Please try again." };
  }
}

export async function createEmployee(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const parsed = createEmployeeSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employees")
    .insert({
      organization_id: membership.organizationId,
      employee_number: parsed.data.employeeNumber,
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      preferred_name: parsed.data.preferredName,
      work_email: parsed.data.workEmail,
      work_phone: parsed.data.workPhone,
      personal_email: parsed.data.personalEmail,
      personal_phone: parsed.data.personalPhone,
      date_of_birth: parsed.data.dateOfBirth,
      address_line_1: parsed.data.addressLine1,
      address_line_2: parsed.data.addressLine2,
      city: parsed.data.city,
      region: parsed.data.region,
      postal_code: parsed.data.postalCode,
      country_code: parsed.data.countryCode,
      emergency_contact_name: parsed.data.emergencyContactName,
      emergency_contact_relationship: parsed.data.emergencyContactRelationship,
      emergency_contact_phone: parsed.data.emergencyContactPhone,
      department_id: parsed.data.departmentId,
      job_title_id: parsed.data.jobTitleId,
      manager_employee_id: parsed.data.managerEmployeeId,
      location_id: parsed.data.locationId,
      employment_type: parsed.data.employmentType,
      employment_status: parsed.data.employmentStatus,
      join_date: parsed.data.joinDate,
      probation_end_date: parsed.data.probationEndDate,
      termination_date: parsed.data.terminationDate,
      salary: parsed.data.salary,
    })
    .select("id")
    .single();

  if (error || !data) {
    const fieldErrors = error ? mapUniqueViolation(error) : null;
    if (fieldErrors) {
      return { success: false, message: "Please check the fields below.", fieldErrors };
    }
    return { success: false, message: "Could not create employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.create",
    entityType: "employee",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(PEOPLE_PATH);

  return { success: true, data: { id: data.id } };
}

export async function updateEmployeeEmployment(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const parsed = employeeEmploymentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (parsed.data.managerEmployeeId === id) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: { managerEmployeeId: ["An employee cannot be their own manager."] },
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("employees")
    .select(
      "employee_number, department_id, job_title_id, manager_employee_id, location_id, employment_type, employment_status, join_date, probation_end_date, termination_date, salary, user_id",
    )
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Employee not found." };
  }

  const cascadeResult = await applyEmploymentStatusSideEffects(supabase, {
    organizationId: membership.organizationId,
    employeeUserId: before.user_id,
    nextStatus: parsed.data.employmentStatus,
  });

  if (!cascadeResult.success) {
    return cascadeResult;
  }

  const { error } = await supabase
    .from("employees")
    .update({
      employee_number: parsed.data.employeeNumber,
      department_id: parsed.data.departmentId,
      job_title_id: parsed.data.jobTitleId,
      manager_employee_id: parsed.data.managerEmployeeId,
      location_id: parsed.data.locationId,
      employment_type: parsed.data.employmentType,
      employment_status: parsed.data.employmentStatus,
      join_date: parsed.data.joinDate,
      probation_end_date: parsed.data.probationEndDate,
      termination_date: parsed.data.terminationDate,
      salary: parsed.data.salary,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    const fieldErrors = mapUniqueViolation(error);
    if (fieldErrors) {
      return { success: false, message: "Please check the fields below.", fieldErrors };
    }
    return { success: false, message: "Could not update employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.update_employment",
    entityType: "employee",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(PEOPLE_PATH);
  revalidatePath(`${PEOPLE_PATH}/${id}`);

  return { success: true };
}

export async function updateEmployeePersonalAdmin(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const parsed = employeePersonalAdminSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("employees")
    .select(
      "first_name, last_name, preferred_name, work_email, work_phone, personal_email, personal_phone, date_of_birth, address_line_1, address_line_2, city, region, postal_code, country_code, emergency_contact_name, emergency_contact_relationship, emergency_contact_phone",
    )
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Employee not found." };
  }

  const { error } = await supabase
    .from("employees")
    .update({
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      preferred_name: parsed.data.preferredName,
      work_email: parsed.data.workEmail,
      work_phone: parsed.data.workPhone,
      personal_email: parsed.data.personalEmail,
      personal_phone: parsed.data.personalPhone,
      date_of_birth: parsed.data.dateOfBirth,
      address_line_1: parsed.data.addressLine1,
      address_line_2: parsed.data.addressLine2,
      city: parsed.data.city,
      region: parsed.data.region,
      postal_code: parsed.data.postalCode,
      country_code: parsed.data.countryCode,
      emergency_contact_name: parsed.data.emergencyContactName,
      emergency_contact_relationship: parsed.data.emergencyContactRelationship,
      emergency_contact_phone: parsed.data.emergencyContactPhone,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    const fieldErrors = mapUniqueViolation(error);
    if (fieldErrors) {
      return { success: false, message: "Please check the fields below.", fieldErrors };
    }
    return { success: false, message: "Could not update employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.update_personal",
    entityType: "employee",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(PEOPLE_PATH);
  revalidatePath(`${PEOPLE_PATH}/${id}`);

  return { success: true };
}

export async function updateEmployeePersonalSelf(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = employeePersonalSelfSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  if (!employeeId) {
    return { success: false, message: "No employee record is linked to your account." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("employees")
    .select(
      "preferred_name, personal_email, personal_phone, date_of_birth, address_line_1, address_line_2, city, region, postal_code, country_code, emergency_contact_name, emergency_contact_relationship, emergency_contact_phone",
    )
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Employee not found." };
  }

  const { error } = await supabase
    .from("employees")
    .update({
      preferred_name: parsed.data.preferredName,
      personal_email: parsed.data.personalEmail,
      personal_phone: parsed.data.personalPhone,
      date_of_birth: parsed.data.dateOfBirth,
      address_line_1: parsed.data.addressLine1,
      address_line_2: parsed.data.addressLine2,
      city: parsed.data.city,
      region: parsed.data.region,
      postal_code: parsed.data.postalCode,
      country_code: parsed.data.countryCode,
      emergency_contact_name: parsed.data.emergencyContactName,
      emergency_contact_relationship: parsed.data.emergencyContactRelationship,
      emergency_contact_phone: parsed.data.emergencyContactPhone,
    })
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update your profile. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.update_personal",
    entityType: "employee",
    entityId: employeeId,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(`${PEOPLE_PATH}/${employeeId}`);

  return { success: true };
}

export async function deactivateEmployee(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("employees")
    .select("employment_status, user_id")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Employee not found." };
  }

  const cascadeResult = await applyEmploymentStatusSideEffects(supabase, {
    organizationId: membership.organizationId,
    employeeUserId: before.user_id,
    nextStatus: "INACTIVE",
  });

  if (!cascadeResult.success) {
    return cascadeResult;
  }

  const { error } = await supabase
    .from("employees")
    .update({ employment_status: "INACTIVE" })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not deactivate employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.deactivate",
    entityType: "employee",
    entityId: id,
    beforeValues: { employment_status: before.employment_status },
    afterValues: { employment_status: "INACTIVE" },
  });

  revalidatePath(PEOPLE_PATH);
  revalidatePath(`${PEOPLE_PATH}/${id}`);

  return { success: true };
}

export async function reactivateEmployee(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("employees")
    .select("employment_status")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Employee not found." };
  }

  const { error } = await supabase
    .from("employees")
    .update({ employment_status: "ACTIVE" })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not reactivate employee. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.reactivate",
    entityType: "employee",
    entityId: id,
    beforeValues: { employment_status: before.employment_status },
    afterValues: { employment_status: "ACTIVE" },
  });

  revalidatePath(PEOPLE_PATH);
  revalidatePath(`${PEOPLE_PATH}/${id}`);

  return { success: true };
}

export async function uploadEmployeeAvatar(
  employeeId: string,
  formData: FormData,
): Promise<ActionResult<{ avatarPath: string }>> {
  const { user, membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data: employee, error: employeeError } = await supabase
    .from("employees")
    .select("avatar_path, user_id")
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (employeeError || !employee) {
    return { success: false, message: "Employee not found." };
  }

  const isSelf = employee.user_id === user.id;
  if (!isSelf && !canManageEmployees(membership.role)) {
    return { success: false, message: "You do not have permission to update this photo." };
  }

  const file = formData.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "No file was provided." };
  }

  if (!ACCEPTED_AVATAR_MIME_TYPES.includes(file.type as (typeof ACCEPTED_AVATAR_MIME_TYPES)[number])) {
    return { success: false, message: "Unsupported file type. Use PNG, JPEG, or WebP." };
  }

  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return { success: false, message: "File is too large. Max size is 2MB." };
  }

  let optimized: { buffer: Buffer; contentType: string };
  try {
    optimized = await optimizeAvatarImage(file);
  } catch {
    return { success: false, message: "Could not process this image. Please try a different photo." };
  }

  const path = `organizations/${membership.organizationId}/employees/${employeeId}/avatar/${Date.now()}-${sanitizeFilename(file.name)}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, optimized.buffer, { contentType: optimized.contentType, upsert: false });

  if (uploadError) {
    return { success: false, message: "Could not upload photo. Please try again." };
  }

  const { error: updateError } = await supabase
    .from("employees")
    .update({ avatar_path: path })
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId);

  if (updateError) {
    return { success: false, message: "Photo uploaded, but could not save it. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee.update_avatar",
    entityType: "employee",
    entityId: employeeId,
    beforeValues: { avatar_path: employee.avatar_path },
    afterValues: { avatar_path: path },
  });

  revalidatePath(PEOPLE_PATH);
  revalidatePath(`${PEOPLE_PATH}/${employeeId}`);

  return { success: true, data: { avatarPath: path } };
}

export async function searchEmployeesForSelector(
  query: string,
  excludeEmployeeId?: string,
  managersOnly?: boolean,
  roleFilter?: OrganizationRole,
): Promise<ActionResult<EmployeeSelectorOption[]>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  let managerIds: string[] | null = null;
  if (managersOnly) {
    const { data: managerRows, error: managerError } = await supabase
      .from("employees")
      .select("manager_employee_id")
      .eq("organization_id", membership.organizationId)
      .is("deleted_at", null)
      .not("manager_employee_id", "is", null)
      .overrideTypes<{ manager_employee_id: string }[], { merge: false }>();

    if (managerError) {
      return { success: false, message: "Could not search employees." };
    }

    managerIds = [...new Set(managerRows.map((row) => row.manager_employee_id))];
    if (managerIds.length === 0) {
      return { success: true, data: [] };
    }
  }

  let roleFilterUserIds: string[] | null = null;
  if (roleFilter) {
    const { data: membershipRows, error: membershipError } = await supabase
      .from("organization_memberships")
      .select("user_id")
      .eq("organization_id", membership.organizationId)
      .eq("role", roleFilter)
      .eq("status", "ACTIVE")
      .overrideTypes<{ user_id: string }[], { merge: false }>();

    if (membershipError) {
      return { success: false, message: "Could not search employees." };
    }

    roleFilterUserIds = [...new Set(membershipRows.map((row) => row.user_id))];
    if (roleFilterUserIds.length === 0) {
      return { success: true, data: [] };
    }
  }

  let selectorQuery = supabase
    .from("employees")
    .select("id, first_name, last_name, preferred_name, employee_number")
    .eq("organization_id", membership.organizationId)
    .is("deleted_at", null)
    .neq("employment_status", "TERMINATED")
    .order("first_name")
    .limit(20);

  const term = sanitizeIlikeTerm(query);
  if (term) {
    selectorQuery = selectorQuery.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,employee_number.ilike.%${term}%`,
    );
  }
  if (excludeEmployeeId) {
    selectorQuery = selectorQuery.neq("id", excludeEmployeeId);
  }
  if (managerIds) {
    selectorQuery = selectorQuery.in("id", managerIds);
  }
  if (roleFilterUserIds) {
    selectorQuery = selectorQuery.in("user_id", roleFilterUserIds);
  }

  const { data, error } = await selectorQuery;

  if (error) {
    return { success: false, message: "Could not search employees." };
  }

  const employees = data ?? [];

  return {
    success: true,
    data: employees.map((employee) => ({
      id: employee.id,
      label: `${employee.first_name} ${employee.last_name}${
        employee.preferred_name ? ` (${employee.preferred_name})` : ""
      } · ${employee.employee_number}`,
      role: roleFilter ?? null,
    })),
  };
}
