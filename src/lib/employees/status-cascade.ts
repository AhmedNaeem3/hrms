import "server-only";

import type { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { ApplyEmploymentStatusSideEffectsArgs } from "@/types/employee";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export async function applyEmploymentStatusSideEffects(
  supabase: SupabaseServerClient,
  args: ApplyEmploymentStatusSideEffectsArgs,
): Promise<ActionResult> {
  if (args.nextStatus !== "INACTIVE" || !args.employeeUserId) {
    return { success: true };
  }

  const { data: linkedMembership } = await supabase
    .from("organization_memberships")
    .select("id, role")
    .eq("organization_id", args.organizationId)
    .eq("user_id", args.employeeUserId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (!linkedMembership) {
    return { success: true };
  }

  if (linkedMembership.role === "ADMIN") {
    const { count } = await supabase
      .from("organization_memberships")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", args.organizationId)
      .eq("role", "ADMIN")
      .eq("status", "ACTIVE");

    if ((count ?? 0) <= 1) {
      return {
        success: false,
        message: "Cannot deactivate the last active Admin in this organization.",
      };
    }
  }

  const { error } = await supabase
    .from("organization_memberships")
    .update({ status: "INACTIVE" })
    .eq("id", linkedMembership.id);

  if (error) {
    return { success: false, message: "Could not update organization access. Please try again." };
  }

  return { success: true };
}
