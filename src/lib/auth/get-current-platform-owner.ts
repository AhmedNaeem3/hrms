import "server-only";
import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const isCurrentUserPlatformOwner = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.from("platform_owners").select("id").eq("id", user.id).maybeSingle();

  return !error && data !== null;
});
