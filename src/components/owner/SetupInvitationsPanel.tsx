"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { revokeSetupInvitation } from "@/actions/owner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { SetupInvitationStatus } from "@/enums";
import type { SetupInvitationSummary, SetupInvitationsPanelProps } from "@/types/owner";

import { InviteOrganizationDialog } from "./InviteOrganizationDialog";

const INVITE_STATUS_TONE: Record<SetupInvitationStatus, "success" | "warning" | "neutral" | "danger"> = {
  PENDING: "warning",
  USED: "success",
  EXPIRED: "neutral",
  REVOKED: "danger",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

const theadClassName = "bg-forest-900 text-caption font-semibold uppercase text-on-dark-muted";

export function SetupInvitationsPanel({ invitations, invitationsTotalCount }: SetupInvitationsPanelProps) {
  const router = useRouter();
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [pendingRevoke, setPendingRevoke] = useState<SetupInvitationSummary | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  async function handleRevokeConfirm() {
    if (!pendingRevoke) return;

    setIsRevoking(true);
    const result = await revokeSetupInvitation(pendingRevoke.id);
    setIsRevoking(false);
    setPendingRevoke(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Invitation revoked.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIsInviteOpen(true)}
          className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          Invite new organization
        </button>
      </div>

      {invitations.length === 0 ? (
        <EmptyState
          title="No invitations yet"
          description="Invite links let a new organization's admin bootstrap their own workspace."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-none border border-hairline">
            <table className="w-full text-left text-body-sm">
              <thead className={theadClassName}>
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Organization hint
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Email hint
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Expires
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Created
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {invitations.map((invite) => (
                  <tr key={invite.id}>
                    <td className="px-4 py-3 text-ink">{invite.organizationNameHint ?? "—"}</td>
                    <td className="px-4 py-3 text-steel">{invite.emailHint ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={invite.status} tone={INVITE_STATUS_TONE[invite.status]} />
                    </td>
                    <td className="px-4 py-3 text-steel">{formatDate(invite.expiresAt)}</td>
                    <td className="px-4 py-3 text-steel">{formatDate(invite.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        {invite.status === "PENDING" ? (
                          <button
                            type="button"
                            onClick={() => setPendingRevoke(invite)}
                            className="rounded-sm px-2 py-1 text-button-sm text-danger-text hover:bg-surface"
                          >
                            Revoke
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-body-sm text-steel">
            Showing {invitations.length} of {invitationsTotalCount}
          </p>
        </>
      )}

      <InviteOrganizationDialog
        open={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onCreated={() => router.refresh()}
      />

      <ConfirmDialog
        open={pendingRevoke !== null}
        title="Revoke this invitation?"
        description="The link will stop working immediately. This cannot be undone."
        confirmLabel="Revoke"
        tone="danger"
        isConfirming={isRevoking}
        onConfirm={handleRevokeConfirm}
        onCancel={() => setPendingRevoke(null)}
      />
    </div>
  );
}
