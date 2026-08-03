import type { SetupInvitationStatus } from "@/enums";

export interface SetupInvitationRow {
  [key: string]: unknown;
  id: string;
  token: string;
  organization_name_hint: string | null;
  email_hint: string | null;
  status: SetupInvitationStatus;
  expires_at: string;
  used_at: string | null;
  used_by_organization_id: string | null;
  created_at: string;
}

export interface SetupInvitationInsert {
  [key: string]: unknown;
  id?: string;
  token?: string;
  organization_name_hint?: string | null;
  email_hint?: string | null;
  status?: SetupInvitationStatus;
  expires_at: string;
  used_at?: string | null;
  used_by_organization_id?: string | null;
  created_at?: string;
}

export type SetupInvitationUpdate = Partial<SetupInvitationInsert>;
