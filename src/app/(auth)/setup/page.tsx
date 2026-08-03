import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { validateSetupInvitation } from "@/actions/setup";
import { SetupForm } from "@/components/auth/SetupForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Set up your workspace",
};

function SetupProblem({ title, description }: { title: string; description: ReactNode }) {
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

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const lookup = await validateSetupInvitation(token);

  switch (lookup.outcome) {
    case "missing":
    case "not_found":
      return (
        <SetupProblem
          title="Setup link required"
          description="Creating a new workspace requires an invite link from the platform owner. Please use the link you were sent."
        />
      );
    case "expired":
      return (
        <SetupProblem
          title="Setup link expired"
          description="This setup link has expired. Please ask the platform owner to send a new invite."
        />
      );
    case "used":
      return (
        <SetupProblem
          title="Setup link already used"
          description="This setup link has already been used to create a workspace. If you need another one, ask the platform owner for a new invite."
        />
      );
    case "revoked":
      return (
        <SetupProblem
          title="Setup link revoked"
          description="This setup link is no longer active. Please ask the platform owner for a new invite."
        />
      );
    case "valid":
      return (
        <SetupForm
          token={token as string}
          organizationNameHint={lookup.organizationNameHint}
          emailHint={lookup.emailHint}
        />
      );
  }
}
