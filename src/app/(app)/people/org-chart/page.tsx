import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getOrgChartData } from "@/actions/employees";
import { OrgChart } from "@/components/people/OrgChart";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canManageEmployees } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Org chart",
};

export default async function OrgChartPage() {
  const { membership } = await requireOrganizationMembership();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Org chart"
        description="The reporting structure across your organization."
        breadcrumbs={
          <Link href="/people" className="text-body-sm text-steel hover:text-ink">
            ← Back to People
          </Link>
        }
      />

      <Suspense fallback={<LoadingSkeleton variant="card" />}>
        <OrgChartSection organizationId={membership.organizationId} canManage={canManageEmployees(membership.role)} />
      </Suspense>
    </div>
  );
}

async function OrgChartSection({ organizationId, canManage }: { organizationId: string; canManage: boolean }) {
  const data = await getOrgChartData(organizationId);

  return <OrgChart roots={data.roots} warnings={data.warnings} totalCount={data.totalCount} canManageEmployees={canManage} />;
}
