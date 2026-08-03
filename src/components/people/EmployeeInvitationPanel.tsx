"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { inviteEmployee, resendInvitation, revokeInvitation } from "@/actions/invitations";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Select } from "@/components/shared/Select";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { OrganizationRole, StatusTone } from "@/enums";
import type { EmployeeInvitationPanelProps, InvitationSummary } from "@/types/invitation";
import { getInvitableRoles, ORGANIZATION_ROLE_LABELS } from "@/utils/permissions";

const STATUS_LABELS: Record<InvitationSummary["status"], string> = {
  PENDING: "Invitation pending",
  ACCEPTED: "Invitation accepted",
  EXPIRED: "Invitation expired",
  REVOKED: "Invitation revoked",
};

const STATUS_TONE: Record<InvitationSummary["status"], StatusTone> = {
  PENDING: "info",
  ACCEPTED: "success",
  EXPIRED: "warning",
  REVOKED: "danger",
};

type EmailTarget = "work" | "personal";

export function EmployeeInvitationPanel({
  employeeId,
  hasUserAccount,
  invitation,
  viewerRole,
  workEmail,
  personalEmail,
}: EmployeeInvitationPanelProps) {
  const router = useRouter();
  const invitableRoles = getInvitableRoles(viewerRole);
  const [intendedRole, setIntendedRole] = useState<OrganizationRole>(invitableRoles[0] ?? "EMPLOYEE");
  const [emailTarget, setEmailTarget] = useState<EmailTarget>("work");
  const [isSending, setIsSending] = useState(false);
  const [pendingAction, setPendingAction] = useState<"resend" | "revoke" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (hasUserAccount) {
    return null;
  }

  const canReinvite = !invitation || invitation.status === "REVOKED";
  const canResendOrRevoke = invitation && (invitation.status === "PENDING" || invitation.status === "EXPIRED");

  const emailTargetOptions = [
    { value: "work" as const, label: `Work — ${workEmail}` },
    ...(personalEmail ? [{ value: "personal" as const, label: `Personal — ${personalEmail}` }] : []),
  ];

  async function handleInvite() {
    setIsSending(true);
    const result = await inviteEmployee(employeeId, { intendedRole, emailTarget });
    setIsSending(false);

    if (!result.success) {
      toast.error(`Invitation not sent: ${result.message}`);
      return;
    }

    toast.success("Invitation sent!");
    router.refresh();
  }

  async function handleConfirm() {
    if (!invitation || !pendingAction) return;

    setIsSubmitting(true);
    const result =
      pendingAction === "resend" ? await resendInvitation(invitation.id) : await revokeInvitation(invitation.id);
    setIsSubmitting(false);
    setPendingAction(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(pendingAction === "resend" ? "Invitation resent." : "Invitation revoked.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-hairline bg-canvas p-4">
      {invitation ? (
        <StatusBadge label={STATUS_LABELS[invitation.status]} tone={STATUS_TONE[invitation.status]} />
      ) : (
        <span className="text-body-sm text-steel">No invitation sent yet.</span>
      )}

      {canReinvite ? (
        <div className="ml-auto flex items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="text-body-sm text-steel">Send to</span>
            <Select
              value={emailTarget}
              onChange={setEmailTarget}
              disabled={isSending}
              className="w-72"
              options={emailTargetOptions}
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-body-sm text-steel">Role</span>
            <Select
              value={intendedRole}
              onChange={setIntendedRole}
              disabled={isSending}
              className="w-40"
              options={invitableRoles.map((role) => ({ value: role, label: ORGANIZATION_ROLE_LABELS[role] }))}
            />
          </label>
          <button
            type="button"
            onClick={handleInvite}
            disabled={isSending}
            className="group relative flex h-11 items-center gap-2 overflow-hidden rounded-sm border border-hairline-strong bg-canvas px-4 text-button-md text-ink transition-colors duration-200 hover:border-brand-green hover:bg-brand-green hover:text-on-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="group-hover:animate-[send-fly-bob_0.6s_ease-in-out_infinite_alternate]">
              <Send
                aria-hidden="true"
                className="h-4 w-4 shrink-0 origin-center transition-transform duration-300 ease-in-out group-hover:translate-x-[1.2em] group-hover:rotate-45 group-hover:scale-110"
              />
            </span>
            <span className="block transition-transform duration-300 ease-in-out group-hover:translate-x-[5em]">
              {isSending ? "Sending…" : invitation ? "Send new invitation" : "Invite"}
            </span>
          </button>
        </div>
      ) : null}

      {canResendOrRevoke ? (
        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPendingAction("resend")}
            className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
          >
            Resend
          </button>
          <button
            type="button"
            onClick={() => setPendingAction("revoke")}
            className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-danger-text"
          >
            Revoke
          </button>
        </div>
      ) : null}

      <ConfirmDialog
        open={pendingAction !== null}
        title={pendingAction === "resend" ? "Resend invitation?" : "Revoke invitation?"}
        description={
          pendingAction === "resend"
            ? "A new invitation email will be sent and the previous link will keep working until it expires."
            : "The invitee will no longer be able to use this invitation link."
        }
        confirmLabel={pendingAction === "resend" ? "Resend" : "Revoke"}
        tone={pendingAction === "revoke" ? "danger" : "default"}
        isConfirming={isSubmitting}
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
