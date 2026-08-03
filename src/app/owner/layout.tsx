import type { ReactNode } from "react";

import { OwnerShell } from "@/components/owner/OwnerShell";
import { requirePlatformOwner } from "@/lib/auth/guards";

export default async function OwnerLayout({ children }: { children: ReactNode }) {
  const user = await requirePlatformOwner();

  return <OwnerShell ownerEmail={user.email}>{children}</OwnerShell>;
}
