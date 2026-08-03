"use client";

import { Menu } from "lucide-react";

import type { AppHeaderProps } from "@/types/layout";

import { GettingStartedProgressRing } from "./GettingStartedProgressRing";
import { NotificationBell } from "./NotificationBell";
import { useSession } from "./SessionProvider";
import { UserMenu } from "./UserMenu";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "PeopleCore HR";

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  const { membership, gettingStarted } = useSession();
  const organizationInitial = membership.organizationName?.trim().charAt(0).toUpperCase() ?? "O";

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
      </div>

      <div className="flex items-center gap-2">
        <div
          title={membership.organizationName}
          className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-body-sm text-on-dark sm:px-3"
        >
          {membership.organizationLogoUrl ? (
            <img
              src={membership.organizationLogoUrl}
              alt=""
              className="h-6 w-6 shrink-0 rounded-sm object-cover"
            />
          ) : (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-surface-feature text-[11px] font-semibold text-brand-green-dark">
              {organizationInitial}
            </div>
          )}
          <span className="sr-only max-w-35 truncate sm:not-sr-only">{membership.organizationName}</span>
        </div>
        {gettingStarted && !gettingStarted.isDismissed && !gettingStarted.isComplete ? (
          <GettingStartedProgressRing completedCount={gettingStarted.completedCount} totalCount={gettingStarted.totalCount} />
        ) : null}
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
