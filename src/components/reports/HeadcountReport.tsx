"use client";

import { Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { listHeadcountReportAction } from "@/actions/reports";
import { DataTable } from "@/components/shared/DataTable";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { Pagination } from "@/components/shared/Pagination";
import { EMPLOYMENT_TYPE_LABELS } from "@/constants";
import type { EmployeeListItem } from "@/types/employee";
import type { DataTableColumn } from "@/types/ui";

export function HeadcountReport() {
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [locationId, setLocationId] = useState<string | null>(null);
  const [joinDateFrom, setJoinDateFrom] = useState("");
  const [joinDateTo, setJoinDateTo] = useState("");

  const [items, setItems] = useState<EmployeeListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listHeadcountReportAction(
        {
          departmentId: departmentId ?? undefined,
          locationId: locationId ?? undefined,
          joinDateFrom: joinDateFrom || undefined,
          joinDateTo: joinDateTo || undefined,
        },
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
  }, [page, departmentId, locationId, joinDateFrom, joinDateTo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const exportParams = new URLSearchParams();
  if (departmentId) exportParams.set("departmentId", departmentId);
  if (locationId) exportParams.set("locationId", locationId);
  if (joinDateFrom) exportParams.set("joinDateFrom", joinDateFrom);
  if (joinDateTo) exportParams.set("joinDateTo", joinDateTo);

  const columns: DataTableColumn<EmployeeListItem>[] = [
    { key: "name", header: "Name", render: (row) => `${row.firstName} ${row.lastName}` },
    { key: "number", header: "Employee #", render: (row) => row.employeeNumber },
    { key: "department", header: "Department", render: (row) => row.departmentName ?? "—" },
    { key: "jobTitle", header: "Job title", render: (row) => row.jobTitleName ?? "—" },
    { key: "location", header: "Location", render: (row) => row.locationName ?? "—" },
    { key: "type", header: "Employment type", render: (row) => EMPLOYMENT_TYPE_LABELS[row.employmentType] },
    { key: "joinDate", header: "Join date", render: (row) => row.joinDate },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <a
          href={`/api/reports/headcount?${exportParams.toString()}`}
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
            id="headcount-department"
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
            id="headcount-location"
            value={locationId}
            onChange={(value) => {
              setLocationId(value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Joined from</span>
          <input
            type="date"
            value={joinDateFrom}
            onChange={(event) => {
              setJoinDateFrom(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-ink">Joined to</span>
          <input
            type="date"
            value={joinDateTo}
            onChange={(event) => {
              setJoinDateTo(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
          />
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        emptyMessage="No employees match these filters."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Employees" />
    </div>
  );
}
