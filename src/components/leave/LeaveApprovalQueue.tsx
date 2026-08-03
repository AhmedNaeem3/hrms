"use client";

import { useState } from "react";
import { toast } from "sonner";

import { approveLeaveRequest } from "@/actions/leave";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { Pagination } from "@/components/shared/Pagination";
import { useLeaveApprovalQueue } from "@/hooks/useLeave";
import { useLeaveRequestDeepLink } from "@/hooks/useLeaveRequestDeepLink";
import type { LeaveApprovalQueueProps, LeaveRequestListItem } from "@/types/leave";
import type { DataTableColumn } from "@/types/ui";

import { RejectLeaveRequestDialog } from "./RejectLeaveRequestDialog";

export function LeaveApprovalQueue({ viewerRole, initialData }: LeaveApprovalQueueProps) {
  const { open } = useLeaveRequestDeepLink();
  const canToggleScope = viewerRole === "ADMIN" || viewerRole === "HR";
  const { items, totalCount, pageSize, page, setPage, scope, setScope, isLoading, reload: load } =
    useLeaveApprovalQueue(initialData);
  const [pendingApprove, setPendingApprove] = useState<LeaveRequestListItem | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [rejectRequestId, setRejectRequestId] = useState<string | null>(null);

  async function handleApproveConfirm() {
    if (!pendingApprove) return;

    setIsApproving(true);
    const result = await approveLeaveRequest(pendingApprove.id);
    setIsApproving(false);
    setPendingApprove(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Leave request approved.");
    load();
  }

  const columns: DataTableColumn<LeaveRequestListItem>[] = [
    { key: "employee", header: "Employee", render: (row) => row.employeeName },
    { key: "leaveType", header: "Leave type", render: (row) => row.leaveTypeName },
    { key: "dates", header: "Dates", render: (row) => `${row.startDate} – ${row.endDate}` },
    { key: "days", header: "Days", render: (row) => row.requestedDays },
    { key: "reason", header: "Reason", render: (row) => row.reason ?? "—" },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setPendingApprove(row);
            }}
            className="rounded-sm bg-brand-green px-3 py-1.5 text-button-md text-on-primary"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setRejectRequestId(row.id);
            }}
            className="rounded-sm border border-hairline-strong px-3 py-1.5 text-button-md text-danger-text"
          >
            Reject
          </button>
        </div>
      ),
    },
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
            All requests
          </button>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(row) => row.id}
        onRowClick={(row) => open(row.id)}
        emptyMessage="No pending leave requests."
        isLoading={isLoading}
      />

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} itemLabel="Requests" />

      <ConfirmDialog
        open={pendingApprove !== null}
        title="Approve leave request?"
        description={
          pendingApprove
            ? `Approve ${pendingApprove.employeeName}'s request for ${pendingApprove.requestedDays} day(s) of ${pendingApprove.leaveTypeName}?`
            : undefined
        }
        confirmLabel="Approve"
        isConfirming={isApproving}
        onConfirm={handleApproveConfirm}
        onCancel={() => setPendingApprove(null)}
      />

      <RejectLeaveRequestDialog
        open={rejectRequestId !== null}
        requestId={rejectRequestId}
        onClose={() => setRejectRequestId(null)}
        onRejected={() => {
          setRejectRequestId(null);
          load();
        }}
      />
    </div>
  );
}
