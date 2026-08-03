"use client";

import { useCallback, useEffect, useState } from "react";

import { listLeaveBalancesAction } from "@/actions/leave";
import { DataTable } from "@/components/shared/DataTable";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import type { LeaveBalanceListItem, LeaveBalancesManagerProps } from "@/types/leave";
import type { DataTableColumn } from "@/types/ui";

import { LeaveBalanceFormDialog } from "./LeaveBalanceFormDialog";

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

export function LeaveBalancesManager({ leaveTypes }: LeaveBalancesManagerProps) {
  const [items, setItems] = useState<LeaveBalanceListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [employeeLabel, setEmployeeLabel] = useState<string | null>(null);
  const [leaveTypeId, setLeaveTypeId] = useState<string>("");
  const [year, setYear] = useState<string>(String(CURRENT_YEAR));
  const [isFormOpen, setIsFormOpen] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listLeaveBalancesAction(
        {
          employeeId: employeeId ?? undefined,
          leaveTypeId: leaveTypeId || undefined,
          year: year ? Number(year) : undefined,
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
  }, [employeeId, leaveTypeId, year, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const columns: DataTableColumn<LeaveBalanceListItem>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "leaveType", header: "Leave type", render: (row) => row.leaveTypeName },
    { key: "year", header: "Year", render: (row) => row.year },
    { key: "allocated", header: "Allocated", render: (row) => row.allocatedDays },
    { key: "used", header: "Used", render: (row) => row.usedDays },
    { key: "pending", header: "Pending", render: (row) => row.pendingDays },
    { key: "adjustment", header: "Adjustment", render: (row) => row.adjustmentDays },
    { key: "available", header: "Available", render: (row) => row.availableDays },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsFormOpen(true)}
          className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          Adjust balance
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <FilterBar
          filters={[
            {
              paramName: "leaveType",
              label: "Leave type",
              value: leaveTypeId,
              options: leaveTypes.map((lt) => ({ value: lt.id, label: lt.name })),
              onChange: (value) => {
                setLeaveTypeId(value);
                setPage(1);
              },
            },
            {
              paramName: "year",
              label: "Year",
              value: year,
              options: YEAR_OPTIONS.map((y) => ({ value: String(y), label: String(y) })),
              onChange: (value) => {
                setYear(value);
                setPage(1);
              },
            },
          ]}
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">Employee</span>
            <EmployeeSelector
              id="filter-balance-employee"
              value={employeeId}
              label={employeeLabel}
              onChange={(value, label) => {
                setEmployeeId(value);
                setEmployeeLabel(label);
                setPage(1);
              }}
              placeholder="All employees"
            />
          </label>
        </FilterBar>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        emptyMessage="No leave balances match your filters."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Balances" />

      <LeaveBalanceFormDialog
        open={isFormOpen}
        leaveTypes={leaveTypes}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          load();
        }}
      />
    </div>
  );
}
