"use client";

import { useSession } from "@/components/layout/SessionProvider";
import type { PermissionGuardProps } from "@/types/ui";

export function PermissionGuard({ allow, children, fallback = null }: PermissionGuardProps) {
  const { membership } = useSession();

  if (!allow(membership.role)) {
    return fallback;
  }

  return children;
}
