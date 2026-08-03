export interface NotificationRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  recipient_employee_id: string;
  type: string;
  entity_type: string;
  entity_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  recipient_employee_id: string;
  type: string;
  entity_type: string;
  entity_id: string;
  message: string;
  is_read?: boolean;
  created_at?: string;
}

export type NotificationUpdate = Partial<NotificationInsert>;

export interface NotificationListItem {
  id: string;
  type: string;
  entityType: string;
  entityId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  href: string | null;
}
