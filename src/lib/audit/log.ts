import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RecordAuditLogInput } from "@/types/audit-log";


export async function recordAuditLog(input: RecordAuditLogInput): Promise<void> {
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("audit_logs").insert({
    organization_id: input.organizationId,
    actor_user_id: input.actorUserId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    before_values: input.beforeValues ?? null,
    after_values: input.afterValues ?? null,
  });

  if (error) {
    console.error("Failed to record audit log", error);
  }
}
