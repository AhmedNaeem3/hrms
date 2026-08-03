"use client";

import { Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

import type { AppSidebarProps } from "@/types/layout";

import { navItems } from "./nav-items";
import { useSession } from "./SessionProvider";

function NavItemIcon({ icon: Icon }: { icon: LucideIcon }) {
  const { pending } = useLinkStatus();

  if (pending) {
    return <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" />;
  }

  return <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />;
}

export function AppSidebar({ onNavigate }: AppSidebarProps) {
  const pathname = usePathname();
  const { membership } = useSession();
  const visibleNavItems = navItems.filter((item) => item.isVisible(membership.role));

  return (
    <nav aria-label="Main navigation" className="flex h-full flex-col gap-1 overflow-y-auto bg-forest-900 p-4">
      {visibleNavItems.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-body-sm font-medium transition-colors ${
              isActive ? "bg-brand-green text-on-primary" : "text-on-dark-muted hover:bg-forest-800"
            }`}
          >
            <NavItemIcon icon={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
