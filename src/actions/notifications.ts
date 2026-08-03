"use server";

import { revalidatePath } from "next/cache";

import { NOTIFICATIONS_WIDGET_LIMIT } from "@/constants";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { toNotificationListItem } from "@/lib/notifications/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { NotificationListItem, NotificationRow } from "@/types/notification";

export async function listMyNotificationsAction(
  limit: number = NOTIFICATIONS_WIDGET_LIMIT,
): Promise<ActionResult<{ items: NotificationListItem[]; unreadCount: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  if (!employeeId) {
    return { success: true, data: { items: [], unreadCount: 0 } };
  }

  const supabase = await createSupabaseServerClient();

  const [{ data, error }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("organization_id", membership.organizationId)
      .eq("recipient_employee_id", employeeId)
      .order("created_at", { ascending: false })
      .limit(limit)
      .overrideTypes<NotificationRow[], { merge: false }>(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .eq("recipient_employee_id", employeeId)
      .eq("is_read", false),
  ]);

  if (error) {
    return { success: false, message: "Could not load notifications. Please try again." };
  }

  return { success: true, data: { items: (data ?? []).map(toNotificationListItem), unreadCount: count ?? 0 } };
}

export async function markNotificationReadAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();
  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) return { success: false, message: "No employee record is linked to your account." };

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .eq("recipient_employee_id", employeeId);

  if (error) return { success: false, message: "Could not update notification. Please try again." };

  revalidatePath("/", "layout");

  return { success: true };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();
  const employeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!employeeId) return { success: false, message: "No employee record is linked to your account." };

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("organization_id", membership.organizationId)
    .eq("recipient_employee_id", employeeId)
    .eq("is_read", false);

  if (error) return { success: false, message: "Could not update notifications. Please try again." };

  revalidatePath("/", "layout");

  return { success: true };
}
