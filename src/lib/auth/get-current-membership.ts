import "server-only";
import { cache } from "react";

import type { OrganizationRole } from "@/enums";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionMembership } from "@/types/auth";

interface MembershipWithOrganizationRow {
  id: string;
  organization_id: string;
  role: OrganizationRole;
  organizations: { name: string; logo_path: string | null } | null;
}

export const getCurrentMembership = cache(async (): Promise<SessionMembership | null> => {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const supabase = await createSupabaseServerClient();

  const { data: membership, error: membershipError } = await supabase
    .from("organization_memberships")
    .select("id, organization_id, role, organizations(name, logo_path)")
    .eq("user_id", user.id)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle()
    .overrideTypes<MembershipWithOrganizationRow, { merge: false }>();

  if (membershipError || !membership || !membership.organizations) {
    return null;
  }

  let organizationLogoUrl: string | null = null;

  if (membership.organizations.logo_path) {
    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(membership.organizations.logo_path);
    organizationLogoUrl = data.publicUrl;
  }

  return {
    id: membership.id,
    organizationId: membership.organization_id,
    organizationName: membership.organizations.name,
    organizationLogoUrl,
    role: membership.role,
  };
});
