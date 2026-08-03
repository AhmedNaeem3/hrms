import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { getPendingInvitationForEmail } from "@/actions/invitations";
import { AcceptInviteForm } from "@/components/auth/AcceptInviteForm";
import { getCurrentUser } from "@/lib/auth/get-current-user";

export const metadata: Metadata = {
  title: "Accept invitation",
};

function InvitationProblem({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 text-center shadow-sm">
      <h1 className="text-heading-4 text-ink">{title}</h1>
      <p className="mt-2 text-body-sm text-steel">{description}</p>
      <Link href="/login" className="mt-6 inline-block text-body-sm text-brand-green-dark">
        Back to sign in
      </Link>
    </div>
  );
}

export default async function AcceptInvitePage() {
  const user = await getCurrentUser();

  if (!user || !user.email) {
    return (
      <InvitationProblem
        title="Invitation link invalid"
        description="This invitation link is invalid or has expired. Please check your email for the correct link, or contact your administrator."
      />
    );
  }

  const lookup = await getPendingInvitationForEmail(user.email);

  if (lookup.outcome === "not_found") {
    return (
      <InvitationProblem
        title="No pending invitation"
        description={`We couldn't find a pending invitation for ${user.email}. It may have already been accepted or revoked — contact your administrator if you believe this is a mistake.`}
      />
    );
  }

  if (lookup.outcome === "expired") {
    return (
      <InvitationProblem
        title="Invitation expired"
        description="This invitation has expired. Please ask your administrator to resend it."
      />
    );
  }

  return (
    <AcceptInviteForm
      organizationName={lookup.organizationName}
      employeeName={lookup.employeeName}
      role={lookup.invitation.intended_role}
    />
  );
}
