"use client";

import { ChevronDown, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { logout } from "@/actions/auth";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";

import { useSession } from "./SessionProvider";

export function UserMenu() {
  const { user, employee } = useSession();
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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="flex items-center gap-2 rounded-sm py-1 pl-1 pr-2 text-body-sm text-on-dark-muted hover:bg-forest-800"
      >
        {employee ? (
          <EmployeeAvatar avatarUrl={employee.avatarUrl} firstName={employee.firstName} lastName={employee.lastName} size="sm" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-green text-on-primary">
            <User aria-hidden="true" className="h-4 w-4" />
          </span>
        )}
        <ChevronDown aria-hidden="true" className="h-4 w-4 text-on-dark-muted" />
        <span className="sr-only">Open user menu</span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-20 mt-2 w-56 rounded-sm border border-hairline bg-canvas py-1 shadow-lg"
        >
          <p className="truncate px-3 py-2 text-body-sm text-steel">{user.email}</p>
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-body-sm text-ink hover:bg-surface"
          >
            <User aria-hidden="true" className="h-4 w-4" />
            Profile
          </Link>
          <form action={logout}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-body-sm text-ink hover:bg-surface"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
