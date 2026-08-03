"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { approveSignupRequest, rejectSignupRequest } from "@/actions/owner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import type { SignupRequestSummary, SignupRequestsPanelProps } from "@/types/owner";

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

const theadClassName = "bg-forest-900 text-caption font-semibold uppercase text-on-dark-muted";

export function SignupRequestsPanel({ signupRequests }: SignupRequestsPanelProps) {
  const router = useRouter();
  const [pendingReject, setPendingReject] = useState<SignupRequestSummary | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  async function handleApprove(request: SignupRequestSummary) {
    setApprovingId(request.id);
    const result = await approveSignupRequest(request.id);
    setApprovingId(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(`Approved — a setup link was emailed to ${request.requesterEmail}.`);
    router.refresh();
  }

  async function handleRejectConfirm() {
    if (!pendingReject) return;

    setIsRejecting(true);
    const result = await rejectSignupRequest(pendingReject.id);
    setIsRejecting(false);
    setPendingReject(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Request rejected.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {signupRequests.length === 0 ? (
        <EmptyState
          title="No pending requests"
          description="Requests submitted from the public signup form will show up here for review."
        />
      ) : (
        <div className="overflow-x-auto rounded-none border border-hairline">
          <table className="w-full text-left text-body-sm">
            <thead className={theadClassName}>
              <tr>
                <th scope="col" className="px-4 py-3">
                  Company
                </th>
                <th scope="col" className="px-4 py-3">
                  Requester
                </th>
                <th scope="col" className="px-4 py-3">
                  Email
                </th>
                <th scope="col" className="px-4 py-3">
                  Submitted
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {signupRequests.map((request) => (
                <tr key={request.id}>
                  <td className="px-4 py-3 text-ink">{request.organizationName}</td>
                  <td className="px-4 py-3 text-ink">
                    {request.requesterFirstName} {request.requesterLastName}
                  </td>
                  <td className="px-4 py-3 text-steel">{request.requesterEmail}</td>
                  <td className="px-4 py-3 text-steel">{formatDate(request.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(request)}
                        disabled={approvingId === request.id}
                        className="rounded-sm bg-brand-green px-2 py-1 text-button-sm text-on-primary disabled:opacity-60"
                      >
                        {approvingId === request.id ? "Approving…" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingReject(request)}
                        className="rounded-sm px-2 py-1 text-button-sm text-danger-text hover:bg-surface"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={pendingReject !== null}
        title="Reject this signup request?"
        description="The requester will get an email letting them know it wasn't approved. This cannot be undone."
        confirmLabel="Reject"
        tone="danger"
        isConfirming={isRejecting}
        onConfirm={handleRejectConfirm}
        onCancel={() => setPendingReject(null)}
      />
    </div>
  );
}
