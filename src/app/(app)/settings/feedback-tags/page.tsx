import type { Metadata } from "next";
import { Suspense } from "react";

import { FeedbackTagsManager } from "@/components/settings/FeedbackTagsManager";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FeedbackTagRow } from "@/types/feedback";
import { canManageFeedbackTags } from "@/utils/permissions";

export const metadata: Metadata = {
  title: "Feedback tags",
};

export default async function FeedbackTagsSettingsPage() {
  const { membership } = await requirePermission(canManageFeedbackTags);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Feedback tags" description="Manage the category tags employees can attach to feedback." />
      <Suspense fallback={<LoadingSkeleton variant="list" rows={5} />}>
        <FeedbackTagsSection organizationId={membership.organizationId} />
      </Suspense>
    </div>
  );
}

async function FeedbackTagsSection({ organizationId }: { organizationId: string }) {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("feedback_tags")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name")
    .overrideTypes<FeedbackTagRow[], { merge: false }>();

  return <FeedbackTagsManager tags={data ?? []} />;
}
