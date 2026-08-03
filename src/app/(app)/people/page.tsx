import { Cake, Network, Plus } from "lucide-react";
import type { Metadata } from "next";

import { PeopleDirectory } from "@/components/people/PeopleDirectory";
import { LinkButton } from "@/components/shared/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canManageEmployees } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "People",
};

export default async function PeoplePage() {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const [{ data: departments }, { data: locations }] = await Promise.all([
    supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", membership.organizationId)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("locations")
      .select("id, name")
      .eq("organization_id", membership.organizationId)
      .eq("is_active", true)
      .order("name"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="People"
        description="Browse and manage employee records for your organization."
        actions={
          <div className="flex items-center gap-2">
            <LinkButton
              href="/people/birthdays"
              icon={<Cake aria-hidden="true" className="h-4 w-4" />}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink hover:bg-surface"
            >
              Birthdays
            </LinkButton>
            <LinkButton
              href="/people/org-chart"
              icon={<Network aria-hidden="true" className="h-4 w-4" />}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink hover:bg-surface"
            >
              Org chart
            </LinkButton>
            {canManageEmployees(membership.role) ? (
              <LinkButton
                href="/people/new"
                icon={<Plus aria-hidden="true" className="h-4 w-4" />}
                className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
              >
                Add employee
              </LinkButton>
            ) : null}
          </div>
        }
      />

      <PeopleDirectory departments={departments ?? []} locations={locations ?? []} />
    </div>
  );
}
