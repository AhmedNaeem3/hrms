"use client";

import { Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { listLeaveBalanceReportAction } from "@/actions/reports";
import { DataTable } from "@/components/shared/DataTable";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { Pagination } from "@/components/shared/Pagination";
import { Select } from "@/components/shared/Select";
import type { LeaveBalanceListItem } from "@/types/leave";
import type { DataTableColumn } from "@/types/ui";

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, index) => {
  const year = CURRENT_YEAR - index;
  return { value: String(year), label: String(year) };
});

export function LeaveBalanceReport() {
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [year, setYear] = useState(CURRENT_YEAR);

  const [items, setItems] = useState<LeaveBalanceListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listLeaveBalanceReportAction(
        { departmentId: departmentId ?? undefined, locationId: locationId ?? undefined, year },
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
  }, [page, departmentId, locationId, year]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const exportParams = new URLSearchParams({ year: String(year) });
  if (departmentId) exportParams.set("departmentId", departmentId);
  if (locationId) exportParams.set("locationId", locationId);

  const columns: DataTableColumn<LeaveBalanceListItem>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "leaveType", header: "Leave type", render: (row) => row.leaveTypeName },
    { key: "allocated", header: "Allocated", render: (row) => row.allocatedDays },
    { key: "used", header: "Used", render: (row) => row.usedDays },
    { key: "pending", header: "Pending", render: (row) => row.pendingDays },
    { key: "available", header: "Available", render: (row) => row.availableDays },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <a
          href={`/api/reports/leave-balances?${exportParams.toString()}`}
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
            id="leave-balance-department"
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
            id="leave-balance-location"
            value={locationId}
            onChange={(value) => {
              setLocationId(value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Year</span>
          <Select
            value={String(year)}
            onChange={(value) => {
              setYear(Number(value));
              setPage(1);
            }}
            options={YEAR_OPTIONS}
          />
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        emptyMessage="No leave balances match these filters."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Balances" />
    </div>
  );
}
