import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";

export default async function DashboardPage() {
  const { membership } = await requireOrganizationMembership();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Dashboard" description="An overview of your day, your team, and the organization." />

      <DashboardSection role={membership.role} />
    </div>
  );
}
