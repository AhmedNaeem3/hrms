import "server-only";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/types/auth";

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return { id: data.user.id, email: data.user.email ?? "" };
});
