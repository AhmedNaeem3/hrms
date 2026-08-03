import type { ReactNode } from "react";

import { getGettingStartedStatus } from "@/actions/organization";
import { AppShell } from "@/components/layout/AppShell";
import { SessionProvider } from "@/components/layout/SessionProvider";
import { getCurrentEmployeeSummary } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { isAdminOrHr } from "@/utils/permissions";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireOrganizationMembership();

  const [employee, gettingStarted] = await Promise.all([
    getCurrentEmployeeSummary(session.membership.organizationId, session.user.id),
    isAdminOrHr(session.membership.role)
      ? getGettingStartedStatus(session.membership.organizationId, { lightweight: true })
      : Promise.resolve(null),
  ]);

  return (
    <SessionProvider session={{ ...session, employee, gettingStarted }}>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
