"use client";

import { useEffect, useState } from "react";

import { getTeamAttendanceContextAction } from "@/actions/attendance";
import { ManualAttendanceEntryDialog } from "@/components/attendance/ManualAttendanceEntryDialog";
import { DataTable } from "@/components/shared/DataTable";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUS_TONE } from "@/constants";
import type { AttendanceStatus } from "@/enums";
import { useTeamAttendance } from "@/hooks/useAttendance";
import type { AttendanceEntryListItem, DepartmentOption, TeamAttendanceSectionProps } from "@/types/attendance";
import type { DataTableColumn } from "@/types/ui";
import { formatTimeInTimezone } from "@/utils/format-datetime";
import { canManageAttendance } from "@/utils/permissions";

const STATUS_OPTIONS = (Object.entries(ATTENDANCE_STATUS_LABELS) as [AttendanceStatus, string][]).map(
  ([value, label]) => ({ value, label }),
);

function formatMinutes(totalMinutes: number | null): string {
  if (totalMinutes === null) return "—";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function TeamAttendanceSection({
  viewerRole,
  organizationTimezone: initialTimezone,
  departments: initialDepartments,
  initialData,
}: TeamAttendanceSectionProps) {
  const canManage = canManageAttendance(viewerRole);
  const canToggleScope = canManage;

  const [employeeLabel, setEmployeeLabel] = useState<string | null>(null);
  const [dialogEntry, setDialogEntry] = useState<AttendanceEntryListItem | null | undefined>(undefined);
  const [organizationTimezone, setOrganizationTimezone] = useState(initialTimezone ?? "UTC");
  const [departments, setDepartments] = useState<DepartmentOption[]>(initialDepartments ?? []);

  useEffect(() => {
    if (initialTimezone !== undefined && initialDepartments !== undefined) return;

    getTeamAttendanceContextAction().then((result) => {
      if (result.success && result.data) {
        setOrganizationTimezone(result.data.organizationTimezone);
        setDepartments(result.data.departments);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    items,
    totalCount,
    pageSize,
    page,
    setPage,
    scope,
    setScope,
    employeeId,
    setEmployeeId,
    departmentId,
    setDepartmentId,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    isLoading,
    reload: load,
  } = useTeamAttendance(initialData);

  const columns: DataTableColumn<AttendanceEntryListItem>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "department", header: "Department", render: (row) => row.departmentName ?? "—" },
    { key: "date", header: "Date", render: (row) => row.attendanceDate },
    { key: "clockIn", header: "Clock in", render: (row) => formatTimeInTimezone(row.clockInAt, organizationTimezone) },
    { key: "clockOut", header: "Clock out", render: (row) => formatTimeInTimezone(row.clockOutAt, organizationTimezone) },
    { key: "total", header: "Total", render: (row) => formatMinutes(row.totalMinutes) },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge label={ATTENDANCE_STATUS_LABELS[row.status]} tone={ATTENDANCE_STATUS_TONE[row.status]} />,
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            headerClassName: "text-right",
            cellClassName: "text-right",
            render: (row: AttendanceEntryListItem) => (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setDialogEntry(row);
                }}
                className="rounded-sm border border-hairline-strong px-3 py-1.5 text-button-md text-ink"
              >
                Edit
              </button>
            ),
          } satisfies DataTableColumn<AttendanceEntryListItem>,
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      {canToggleScope ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setScope("team")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "team" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            My team
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "all" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            All employees
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3">
        {canManage ? (
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">Employee</span>
            <EmployeeSelector
              id="attendance-filter-employee"
              value={employeeId}
              label={employeeLabel}
              onChange={(value, label) => {
                setEmployeeId(value);
                setEmployeeLabel(label);
              }}
              placeholder="All employees"
            />
          </label>
        ) : null}

        <FilterBar
          filters={[
            {
              paramName: "department",
              label: "Department",
              value: departmentId,
              options: departments.map((department) => ({ value: department.id, label: department.name })),
              onChange: (value) => setDepartmentId(value),
            },
            {
              paramName: "status",
              label: "Status",
              value: status,
              options: STATUS_OPTIONS,
              onChange: (value) => setStatus((value as AttendanceStatus) || ""),
            },
          ]}
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            />
          </label>
          {canManage ? (
            <button
              type="button"
              onClick={() => setDialogEntry(null)}
              className="h-11 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
            >
              Add entry
            </button>
          ) : null}
        </FilterBar>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        emptyMessage="No attendance records found."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Entries" />

      {canManage ? (
        <ManualAttendanceEntryDialog
          open={dialogEntry !== undefined}
          entry={dialogEntry ?? null}
          organizationTimezone={organizationTimezone}
          onClose={() => setDialogEntry(undefined)}
          onSaved={() => {
            setDialogEntry(undefined);
            load();
          }}
        />
      ) : null}
    </div>
  );
}
