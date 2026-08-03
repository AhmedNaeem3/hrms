"use client";

import { useState } from "react";
import { toast } from "sonner";

import { cancelLeaveRequest } from "@/actions/leave";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LEAVE_REQUEST_STATUS_LABELS, LEAVE_REQUEST_STATUS_TONE } from "@/constants";
import { useMyLeaveRequests } from "@/hooks/useLeave";
import { useLeaveRequestDeepLink } from "@/hooks/useLeaveRequestDeepLink";
import type { LeaveRequestListItem, MyLeaveRequestsTableProps } from "@/types/leave";
import type { DataTableColumn } from "@/types/ui";

export function MyLeaveRequestsTable({ initialData }: MyLeaveRequestsTableProps) {
  const { open } = useLeaveRequestDeepLink();
  const { items, totalCount, pageSize, page, setPage, isLoading, reload: load } = useMyLeaveRequests(initialData);
  const [pendingCancel, setPendingCancel] = useState<LeaveRequestListItem | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  async function handleCancelConfirm() {
    if (!pendingCancel) return;

    setIsCancelling(true);
    const result = await cancelLeaveRequest(pendingCancel.id);
    setIsCancelling(false);
    setPendingCancel(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Leave request cancelled.");
    load();
  }

  const columns: DataTableColumn<LeaveRequestListItem>[] = [
    { key: "leaveType", header: "Leave type", render: (row) => row.leaveTypeName },
    { key: "dates", header: "Dates", render: (row) => `${row.startDate} – ${row.endDate}` },
    { key: "days", header: "Days", render: (row) => row.requestedDays },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge label={LEAVE_REQUEST_STATUS_LABELS[row.status]} tone={LEAVE_REQUEST_STATUS_TONE[row.status]} />,
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) =>
        row.status === "PENDING" ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setPendingCancel(row);
            }}
            className="rounded-sm border border-hairline-strong px-3 py-1.5 text-button-md text-danger-text"
          >
            Cancel
          </button>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        onRowClick={(row) => open(row.id)}
        emptyMessage="You haven't requested any leave yet."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Requests" />

      <ConfirmDialog
        open={pendingCancel !== null}
        title="Cancel leave request?"
        description="This will cancel your pending leave request and release the reserved balance."
        confirmLabel="Cancel request"
        tone="danger"
        isConfirming={isCancelling}
        onConfirm={handleCancelConfirm}
        onCancel={() => setPendingCancel(null)}
      />
    </div>
  );
}
