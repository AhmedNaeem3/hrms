"use client";

import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { listMyNotificationsAction, markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/notifications";
import { useSession } from "@/components/layout/SessionProvider";
import { NOTIFICATIONS_WIDGET_LIMIT } from "@/constants";
import { toNotificationListItem } from "@/lib/notifications/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { NotificationListItem, NotificationRow } from "@/types/notification";
import { playNotificationSound } from "@/utils/play-notification-sound";

export function useNotifications() {
  const { employee } = useSession();
  const employeeId = employee?.id ?? null;
  const router = useRouter();

  const [items, setItems] = useState<NotificationListItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, startTransition] = useTransition();
  const itemsRef = useRef<NotificationListItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const load = useCallback(() => {
    startTransition(async () => {
      const result = await listMyNotificationsAction();

      if (result.success && result.data) {
        setItems(result.data.items);
        setUnreadCount(result.data.unreadCount);
      }
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);


  useEffect(() => {
    if (!employeeId) return;

    const supabase = createSupabaseBrowserClient();

    const channel = supabase
      .channel(`notifications:${employeeId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_employee_id=eq.${employeeId}` },
        (payload: RealtimePostgresChangesPayload<NotificationRow>) => {
          const row = payload.new as NotificationRow;
          const item = toNotificationListItem(row);

          setItems((current) => [item, ...current].slice(0, NOTIFICATIONS_WIDGET_LIMIT));
          setUnreadCount((count) => count + 1);

          playNotificationSound();
          toast(item.message, item.href ? { action: { label: "View", onClick: () => router.push(item.href!) } } : undefined);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications", filter: `recipient_employee_id=eq.${employeeId}` },
        (payload: RealtimePostgresChangesPayload<NotificationRow>) => {
          const row = payload.new as NotificationRow;
          if (!row.is_read) return;

          const wasUnread = itemsRef.current.some((item) => item.id === row.id && !item.isRead);
          setItems((current) => current.map((item) => (item.id === row.id ? { ...item, isRead: true } : item)));
          if (wasUnread) {
            setUnreadCount((count) => Math.max(0, count - 1));
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId, router]);

  const markRead = useCallback((id: string) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
    setUnreadCount((count) => Math.max(0, count - 1));
    startTransition(async () => {
      await markNotificationReadAction(id);
    });
  }, []);

  const markAllRead = useCallback(() => {
    setItems((current) => current.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  }, []);

  return { items, unreadCount, loading, refresh: load, markRead, markAllRead };
}
