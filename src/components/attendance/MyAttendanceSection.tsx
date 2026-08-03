"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { clockIn, clockOut, getMyAttendanceContextAction } from "@/actions/attendance";
import { DataTable } from "@/components/shared/DataTable";
import { FilterBar } from "@/components/shared/FilterBar";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUS_TONE } from "@/constants";
import type { AttendanceStatus } from "@/enums";
import { useMyAttendance } from "@/hooks/useAttendance";
import type { AttendanceEntryListItem, MyAttendanceSectionProps } from "@/types/attendance";
import type { DataTableColumn } from "@/types/ui";
import { formatTimeInTimezone } from "@/utils/format-datetime";

const STATUS_OPTIONS = (Object.entries(ATTENDANCE_STATUS_LABELS) as [AttendanceStatus, string][]).map(
  ([value, label]) => ({ value, label }),
);

function formatMinutes(totalMinutes: number | null): string {
  if (totalMinutes === null) return "—";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function MyAttendanceSection({ initialOpenEntry, organizationTimezone: initialTimezone, initialData }: MyAttendanceSectionProps) {
  const [openEntry, setOpenEntry] = useState<AttendanceEntryListItem | null>(initialOpenEntry ?? null);
  const [organizationTimezone, setOrganizationTimezone] = useState(initialTimezone ?? "UTC");
  const [isClocking, setIsClocking] = useState(false);

  useEffect(() => {
    if (initialOpenEntry !== undefined && initialTimezone !== undefined) return;

    getMyAttendanceContextAction().then((result) => {
      if (result.success && result.data) {
        setOpenEntry(result.data.openEntry);
        setOrganizationTimezone(result.data.organizationTimezone);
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
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    status,
    setStatus,
    isLoading,
    reload: load,
  } = useMyAttendance(initialData);

  async function handleClockIn() {
    setIsClocking(true);
    const result = await clockIn();
    setIsClocking(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setOpenEntry(result.data ?? null);
    toast.success("Clocked in.");
    load();
  }

  async function handleClockOut() {
    setIsClocking(true);
    const result = await clockOut();
    setIsClocking(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setOpenEntry(null);
    toast.success("Clocked out.");
    load();
  }

  const columns: DataTableColumn<AttendanceEntryListItem>[] = [
    { key: "date", header: "Date", render: (row) => row.attendanceDate },
    { key: "clockIn", header: "Clock in", render: (row) => formatTimeInTimezone(row.clockInAt, organizationTimezone) },
    { key: "clockOut", header: "Clock out", render: (row) => formatTimeInTimezone(row.clockOutAt, organizationTimezone) },
    { key: "total", header: "Total", render: (row) => formatMinutes(row.totalMinutes) },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge label={ATTENDANCE_STATUS_LABELS[row.status]} tone={ATTENDANCE_STATUS_TONE[row.status]} />,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <div>
          {openEntry ? (
            <>
              <p className="text-body-sm text-steel">Clocked in at</p>
              <p className="text-heading-4 text-ink">{formatTimeInTimezone(openEntry.clockInAt, organizationTimezone)}</p>
            </>
          ) : (
            <p className="text-body-md text-steel">You are not currently clocked in.</p>
          )}
        </div>
        {openEntry ? (
          <button
            type="button"
            onClick={handleClockOut}
            disabled={isClocking}
            className="rounded-sm bg-danger-text px-5 py-2.5 text-button-md text-on-dark disabled:opacity-60"
          >
            {isClocking ? "Please wait…" : "Clock out"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleClockIn}
            disabled={isClocking}
            className="rounded-sm bg-brand-green px-5 py-2.5 text-button-md text-on-primary disabled:opacity-60"
          >
            {isClocking ? "Please wait…" : "Clock in"}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <FilterBar
          filters={[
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
        </FilterBar>

        <DataTable
          columns={columns}
          rows={items}
          getRowKey={(row) => row.id}
          emptyMessage="No attendance records yet."
          isLoading={isLoading}
        />

        <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Entries" />
      </div>
    </div>
  );
}
