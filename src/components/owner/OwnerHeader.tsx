"use client";

import { LogOut, Menu } from "lucide-react";

import { logout } from "@/actions/auth";
import type { OwnerHeaderProps } from "@/types/layout";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "PeopleCore HR";

export function OwnerHeader({ ownerEmail, onMenuClick }: OwnerHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-hairline bg-forest-900 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-sm text-on-dark-muted hover:bg-forest-800 lg:hidden"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <span className="text-heading-5 text-on-dark">{appName}</span>
        <span className="rounded-full bg-surface-feature px-2.5 py-0.5 text-caption font-semibold text-brand-green-dark">
          Platform owner
        </span>
      </div>

      <div className="flex items-center gap-4">
        <span className="hidden text-body-sm text-on-dark-muted sm:inline">{ownerEmail}</span>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-sm border border-forest-700 px-3 py-2 text-button-sm text-on-dark hover:bg-forest-800"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
