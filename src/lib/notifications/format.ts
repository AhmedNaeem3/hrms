import type { NotificationListItem, NotificationRow } from "@/types/notification";

export function resolveNotificationHref(entityType: string, entityId: string): string | null {
  if (entityType === "feedback_entry") return `/feedback/${entityId}`;

  if (entityType === "project_task") return `/projects/tasks/${entityId}`;
  return null;
}

export function toNotificationListItem(row: NotificationRow): NotificationListItem {
  return {
    id: row.id,
    type: row.type,
    entityType: row.entity_type,
    entityId: row.entity_id,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
    href: resolveNotificationHref(row.entity_type, row.entity_id),
  };
}
