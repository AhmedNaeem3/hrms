"use client";

import { Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { listAttendanceSummaryReportAction } from "@/actions/reports";
import { DataTable } from "@/components/shared/DataTable";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { Pagination } from "@/components/shared/Pagination";
import type { AttendanceSummaryRow } from "@/types/report";
import type { DataTableColumn } from "@/types/ui";

function todayLocal(): string {
  return new Date().toISOString().slice(0, 10);
}

function firstOfMonth(): string {
  return `${todayLocal().slice(0, 7)}-01`;
}

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function AttendanceSummaryReport() {
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(firstOfMonth);
  const [dateTo, setDateTo] = useState(todayLocal);

  const [items, setItems] = useState<AttendanceSummaryRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listAttendanceSummaryReportAction(
        { departmentId: departmentId ?? undefined, locationId: locationId ?? undefined, dateFrom, dateTo },
        page,
      );
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, departmentId, locationId, dateFrom, dateTo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const exportParams = new URLSearchParams({ dateFrom, dateTo });
  if (departmentId) exportParams.set("departmentId", departmentId);
  if (locationId) exportParams.set("locationId", locationId);

  const columns: DataTableColumn<AttendanceSummaryRow>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "department", header: "Department", render: (row) => row.departmentName ?? "—" },
    { key: "daysPresent", header: "Days present", render: (row) => row.daysPresent },
    { key: "totalHours", header: "Total hours", render: (row) => formatMinutes(row.totalMinutes) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <a
          href={`/api/reports/attendance-summary?${exportParams.toString()}`}
          className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          <Download aria-hidden="true" className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Department</span>
          <DepartmentSelector
            id="attendance-summary-department"
            value={departmentId}
            onChange={(value) => {
              setDepartmentId(value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Location</span>
          <LocationSelector
            id="attendance-summary-location"
            value={locationId}
            onChange={(value) => {
              setLocationId(value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">From</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">To</span>
          <input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
          />
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.employeeId}
        emptyMessage="No attendance records match these filters."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Employees" />
    </div>
  );
}
