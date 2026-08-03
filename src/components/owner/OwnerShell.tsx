"use client";

import { useState } from "react";

import type { OwnerShellProps } from "@/types/layout";

import { OwnerHeader } from "./OwnerHeader";
import { OwnerMobileNavDrawer } from "./OwnerMobileNavDrawer";
import { OwnerSidebar } from "./OwnerSidebar";

export function OwnerShell({ ownerEmail, children }: OwnerShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <OwnerHeader ownerEmail={ownerEmail} onMenuClick={() => setMobileNavOpen(true)} />
      <div className="flex flex-1">
        <div className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-hairline bg-forest-900 lg:block">
          <OwnerSidebar />
        </div>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      <OwnerMobileNavDrawer open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
    </div>
  );
}
