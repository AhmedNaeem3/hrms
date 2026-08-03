import type { Metadata } from "next";

import { getOrganizationsOverview, getPendingSignupRequestCount } from "@/actions/owner";
import { OwnerDashboard } from "@/components/owner/OwnerDashboard";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Platform owner dashboard",
};

export default async function OwnerDashboardPage() {
  const [organizationsResult, pendingCountResult] = await Promise.all([
    getOrganizationsOverview(1),
    getPendingSignupRequestCount(),
  ]);

  if (!organizationsResult.success) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Dashboard" />
        <ErrorState description={organizationsResult.message} />
      </div>
    );
  }

  if (!pendingCountResult.success) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Dashboard" />
        <ErrorState description={pendingCountResult.message} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Dashboard" description="Every workspace on this platform, at a glance." />
      <OwnerDashboard
        organizations={organizationsResult.data?.items ?? []}
        organizationsTotalCount={organizationsResult.data?.totalCount ?? 0}
        organizationsPage={1}
        totalEmployees={organizationsResult.data?.totalEmployees ?? 0}
        totalAdmins={organizationsResult.data?.totalAdmins ?? 0}
        pendingSignupRequestCount={pendingCountResult.data ?? 0}
      />
    </div>
  );
}
