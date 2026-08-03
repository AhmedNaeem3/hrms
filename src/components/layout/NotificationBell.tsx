"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { useNotifications } from "@/hooks/useNotifications";
import { formatRelativeTime } from "@/utils/format-datetime";

export function NotificationBell() {
  const { items, unreadCount, markRead, markAllRead, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        className="relative flex h-10 w-10 items-center justify-center rounded-sm text-on-dark-muted hover:bg-forest-800"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-text px-1 text-[10px] font-semibold text-on-dark"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-sm border border-hairline bg-canvas shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-hairline px-3 py-2">
            <span className="text-body-sm font-semibold text-ink">Notifications</span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="text-caption font-medium text-brand-green-dark hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-body-sm text-steel">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-hairline-soft overflow-y-auto">
              {items.map((item) => {
                const content = (
                  <div className={`flex flex-col gap-1 px-3 py-2.5 ${item.isRead ? "" : "bg-surface-feature"}`}>
                    <span className="text-body-sm text-ink">{item.message}</span>
                    <span className="text-caption text-steel">{formatRelativeTime(item.createdAt)}</span>
                  </div>
                );

                return (
                  <li key={item.id}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        role="menuitem"
                        onClick={() => {
                          setOpen(false);
                          if (!item.isRead) markRead(item.id);
                        }}
                        className="block hover:bg-surface"
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => !item.isRead && markRead(item.id)}
                        className="block w-full text-left hover:bg-surface"
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
