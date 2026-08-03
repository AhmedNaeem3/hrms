import type { MembershipStatus, OrganizationRole } from "@/enums";

export interface OrganizationMembershipRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  status: MembershipStatus;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMembershipInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  status?: MembershipStatus;
  created_at?: string;
  updated_at?: string;
}

export type OrganizationMembershipUpdate = Partial<OrganizationMembershipInsert>;
