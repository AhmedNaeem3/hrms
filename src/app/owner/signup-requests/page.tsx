import type { Metadata } from "next";

import { listSignupRequests } from "@/actions/owner";
import { SignupRequestsPanel } from "@/components/owner/SignupRequestsPanel";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Signup requests",
};

export default async function OwnerSignupRequestsPage() {
  const result = await listSignupRequests();

  if (!result.success) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Signup requests" />
        <ErrorState description={result.message} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Signup requests"
        description="Review and approve or reject workspace requests submitted from the public signup form."
      />
      <SignupRequestsPanel signupRequests={result.data ?? []} />
    </div>
  );
}
