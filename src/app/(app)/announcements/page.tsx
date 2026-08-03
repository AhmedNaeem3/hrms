import { Plus } from "lucide-react";
import type { Metadata } from "next";

import { getOrganizationTimezone } from "@/actions/attendance";
import { AnnouncementFeed } from "@/components/announcements/AnnouncementFeed";
import { LinkButton } from "@/components/shared/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { canManageAnnouncements } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Announcements",
};

export default async function AnnouncementsPage() {
  const { membership } = await requireOrganizationMembership();
  const canManage = canManageAnnouncements(membership.role);
  const organizationTimezone = await getOrganizationTimezone(membership.organizationId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Announcements"
        description="Company-wide and targeted updates for your organization."
        actions={
          canManage ? (
            <LinkButton
              href="/announcements/new"
              icon={<Plus aria-hidden="true" className="h-4 w-4" />}
              className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
            >
              New announcement
            </LinkButton>
          ) : null
        }
      />

      <AnnouncementFeed organizationTimezone={organizationTimezone} canManage={canManage} />
    </div>
  );
}
