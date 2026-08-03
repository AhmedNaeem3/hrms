import "server-only";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getOrganizationTimezoneCached = cache(async (organizationId: string): Promise<string> => {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("organizations")
    .select("timezone")
    .eq("id", organizationId)
    .maybeSingle<{ timezone: string }>();

  return data?.timezone ?? "UTC";
});
