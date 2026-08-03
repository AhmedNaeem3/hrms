import "server-only";
import { cache } from "react";

import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CurrentEmployeeSummary {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

// Cached per request: every authenticated page already resolves this via the layout,
// so getCurrentEmployeeId reuses it instead of issuing a second identical query.
export const getCurrentEmployeeSummary = cache(async (
  organizationId: string,
  userId: string,
): Promise<CurrentEmployeeSummary | null> => {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employees")
    .select("id, first_name, last_name, avatar_path")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    firstName: data.first_name,
    lastName: data.last_name,
    avatarUrl: data.avatar_path ? supabase.storage.from(STORAGE_BUCKET).getPublicUrl(data.avatar_path).data.publicUrl : null,
  };
});

export const getCurrentEmployeeId = cache(async (
  organizationId: string,
  userId: string,
): Promise<string | null> => {
  const summary = await getCurrentEmployeeSummary(organizationId, userId);
  return summary?.id ?? null;
});
