"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { getOrganizationsOverview } from "@/actions/owner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { StatCard } from "@/components/shared/StatCard";
import { OWNER_ORGANIZATIONS_PAGE_SIZE, type OwnerDashboardProps } from "@/types/owner";

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

const theadClassName = "bg-forest-900 text-caption font-semibold uppercase text-on-dark-muted";

export function OwnerDashboard({
  organizations,
  organizationsTotalCount,
  organizationsPage,
  totalEmployees,
  totalAdmins,
  pendingSignupRequestCount,
}: OwnerDashboardProps) {
  const [orgState, setOrgState] = useState({
    items: organizations,
    totalCount: organizationsTotalCount,
    page: organizationsPage,
    isLoading: false,
  });

  async function handleOrgPageChange(page: number) {
    setOrgState((prev) => ({ ...prev, isLoading: true }));
    const result = await getOrganizationsOverview(page);
    if (!result.success) {
      toast.error(result.message);
      setOrgState((prev) => ({ ...prev, isLoading: false }));
      return;
    }
    setOrgState({
      items: result.data?.items ?? [],
      totalCount: result.data?.totalCount ?? 0,
      page,
      isLoading: false,
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard label="Organizations" value={orgState.totalCount} />
        <StatCard label="Total employees" value={totalEmployees} />
        <StatCard label="Total admins" value={totalAdmins} />
        <StatCard
          label="Pending signup requests"
          value={pendingSignupRequestCount}
          href="/owner/signup-requests"
        />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-5 text-ink">Organizations</h2>
        </div>

        {orgState.items.length === 0 ? (
          <EmptyState
            title="No organizations yet"
            description="Invite the first organization from Setup invitations to get started."
            action={
              <Link
                href="/owner/setup-invitations"
                className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
                Setup invitations
              </Link>
            }
          />
        ) : (
          <>
            <div className={`overflow-x-auto rounded-none border border-hairline ${orgState.isLoading ? "opacity-60" : ""}`}>
              <table className="w-full text-left text-body-sm">
                <thead className={theadClassName}>
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Name
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Workspace URL
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Employees
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Admins
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline-soft">
                  {orgState.items.map((org) => (
                    <tr key={org.id}>
                      <td className="px-4 py-3 text-ink">{org.name}</td>
                      <td className="px-4 py-3 text-steel">{org.slug}</td>
                      <td className="px-4 py-3 text-ink">{org.employeeCount}</td>
                      <td className="px-4 py-3 text-ink">{org.adminCount}</td>
                      <td className="px-4 py-3 text-steel">{formatDate(org.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {orgState.totalCount > OWNER_ORGANIZATIONS_PAGE_SIZE ? (
              <Pagination
                page={orgState.page}
                pageSize={OWNER_ORGANIZATIONS_PAGE_SIZE}
                totalCount={orgState.totalCount}
                onPageChange={handleOrgPageChange}
                itemLabel="organizations"
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
