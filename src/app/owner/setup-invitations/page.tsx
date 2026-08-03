import type { Metadata } from "next";

import { listSetupInvitations } from "@/actions/owner";
import { SetupInvitationsPanel } from "@/components/owner/SetupInvitationsPanel";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Setup invitations",
};

export default async function OwnerSetupInvitationsPage() {
  const result = await listSetupInvitations();

  if (!result.success) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Setup invitations" />
        <ErrorState description={result.message} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Setup invitations"
        description="Invite links let a new organization's admin bootstrap their own workspace."
      />
      <SetupInvitationsPanel
        invitations={result.data?.items ?? []}
        invitationsTotalCount={result.data?.totalCount ?? 0}
      />
    </div>
  );
}
