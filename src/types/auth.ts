import type { ReactNode } from "react";

import type { OrganizationRole } from "@/enums";
import type { GettingStartedStatus } from "@/types/getting-started";

export interface SessionUser {
  id: string;
  email: string;
}

export interface SessionMembership {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationLogoUrl: string | null;
  role: OrganizationRole;
}

export interface SessionEmployee {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface Session {
  user: SessionUser;
  membership: SessionMembership;
  employee?: SessionEmployee | null;
  gettingStarted?: Pick<GettingStartedStatus, "completedCount" | "totalCount" | "isComplete" | "isDismissed"> | null;
}

export interface SessionProviderProps {
  session: Session;
  children: ReactNode;
}

export interface SetupFormProps {
  token: string;
  organizationNameHint: string | null;
  emailHint: string | null;
}
