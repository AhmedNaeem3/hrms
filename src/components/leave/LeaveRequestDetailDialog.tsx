"use client";

import { FileText, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import {
  approveLeaveRequest,
  getLeaveAttachmentDownloadUrlAction,
  getLeaveRequestDetailAction,
  notifyManagerToReviewLeaveRequest,
} from "@/actions/leave";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LEAVE_REQUEST_STATUS_LABELS, LEAVE_REQUEST_STATUS_TONE } from "@/constants";
import type { LeaveRequestDetail, LeaveRequestDetailDialogProps } from "@/types/leave";

import { RejectLeaveRequestDialog } from "./RejectLeaveRequestDialog";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LeaveRequestDetailDialog({ open, requestId, onClose, onDecided }: LeaveRequestDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [detail, setDetail] = useState<LeaveRequestDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [isNotifyingManager, setIsNotifyingManager] = useState(false);
  const [rejectRequestId, setRejectRequestId] = useState<string | null>(null);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !requestId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting local state when the dialog closes, not synchronizing from a render
      setDetail(null);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    getLeaveRequestDetailAction(requestId).then((result) => {
      if (cancelled) return;
      setIsLoading(false);
      if (!result.success) {
        setLoadError(result.message);
        return;
      }
      setDetail(result.data ?? null);
    });

    return () => {
      cancelled = true;
    };
  }, [open, requestId]);

  async function handleApprove() {
    if (!requestId) return;

    setIsApproving(true);
    const result = await approveLeaveRequest(requestId);
    setIsApproving(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Leave request approved.");
    onDecided();
  }

  async function handleViewAttachment(attachmentId: string) {
    const result = await getLeaveAttachmentDownloadUrlAction(attachmentId);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    window.open(result.data?.url, "_blank", "noopener,noreferrer");
  }

  async function handleNotifyManager() {
    if (!requestId) return;

    setIsNotifyingManager(true);
    const result = await notifyManagerToReviewLeaveRequest(requestId);
    setIsNotifyingManager(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Email sent to the manager.");
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) onClose();
        }}
        aria-labelledby={titleId}
        className="fixed inset-0 m-auto max-h-[90vh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
      >
        <div className="relative p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
          <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
            Leave request
          </h2>

          {isLoading ? <p className="mt-6 text-body-sm text-steel">Loading…</p> : null}
          {loadError ? <p className="mt-6 text-body-sm text-danger-text">{loadError}</p> : null}

          {detail ? (
            <div className="mt-4 flex flex-col gap-6">
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Employee</dt>
                  <dd className="text-body-md text-ink">{detail.employeeName}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Leave type</dt>
                  <dd className="text-body-md text-ink">{detail.leaveTypeName}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Dates</dt>
                  <dd className="text-body-md text-ink">
                    {detail.startDate} – {detail.endDate}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Days</dt>
                  <dd className="text-body-md text-ink">{detail.requestedDays}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Status</dt>
                  <dd>
                    <StatusBadge
                      label={LEAVE_REQUEST_STATUS_LABELS[detail.status]}
                      tone={LEAVE_REQUEST_STATUS_TONE[detail.status]}
                    />
                  </dd>
                </div>
                {detail.approverName ? (
                  <div className="flex flex-col gap-1">
                    <dt className="text-caption font-semibold uppercase tracking-wide text-steel">
                      Decided by
                    </dt>
                    <dd className="text-body-md text-ink">{detail.approverName}</dd>
                  </div>
                ) : null}
              </dl>

              {detail.reason ? (
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-semibold uppercase tracking-wide text-steel">Reason</span>
                  <p className="text-body-md text-ink">{detail.reason}</p>
                </div>
              ) : null}

              {detail.approverComment ? (
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-semibold uppercase tracking-wide text-steel">
                    Approver comment
                  </span>
                  <p className="text-body-md text-ink">{detail.approverComment}</p>
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <span className="text-caption font-semibold uppercase tracking-wide text-steel">Attachments</span>
                {detail.attachments.length === 0 ? (
                  <p className="text-body-sm text-steel">No attachments.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {detail.attachments.map((attachment) => (
                      <li
                        key={attachment.id}
                        className="flex items-center justify-between gap-3 rounded-sm border border-hairline px-3 py-2"
                      >
                        <span className="flex items-center gap-2 text-body-sm text-ink">
                          <FileText aria-hidden="true" className="h-4 w-4 text-steel" />
                          {attachment.originalFilename}
                          <span className="text-caption text-steel">({formatFileSize(attachment.fileSize)})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleViewAttachment(attachment.id)}
                          className="rounded-sm border border-hairline-strong px-3 py-1.5 text-button-md text-ink"
                        >
                          View
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {detail.canDecide || detail.canNotifyManager ? (
                <div className="flex flex-wrap justify-end gap-3 border-t border-hairline-soft pt-4">
                  {detail.canNotifyManager ? (
                    <button
                      type="button"
                      onClick={handleNotifyManager}
                      disabled={isNotifyingManager}
                      className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink disabled:opacity-60"
                    >
                      {isNotifyingManager ? "Sending…" : "Ask manager to review"}
                    </button>
                  ) : null}
                  {detail.canDecide ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setRejectRequestId(detail.id)}
                        className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-danger-text"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={isApproving}
                        className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
                      >
                        {isApproving ? "Approving…" : "Approve"}
                      </button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </dialog>

      <RejectLeaveRequestDialog
        open={rejectRequestId !== null}
        requestId={rejectRequestId}
        onClose={() => setRejectRequestId(null)}
        onRejected={() => {
          setRejectRequestId(null);
          onDecided();
        }}
      />
    </>
  );
}
