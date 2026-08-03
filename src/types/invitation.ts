import type { InvitationStatus, OrganizationRole } from "@/enums";

export interface InvitationRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  email: string;
  intended_role: OrganizationRole;
  token: string;
  status: InvitationStatus;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvitationInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  employee_id: string;
  email: string;
  intended_role: OrganizationRole;
  token?: string;
  status?: InvitationStatus;
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type InvitationUpdate = Partial<InvitationInsert>;

export interface InvitationSummary {
  id: string;
  status: InvitationStatus;
  intendedRole: OrganizationRole;
  email: string;
  expiresAt: string;
  createdAt: string;
}

export interface EmployeeInvitationPanelProps {
  employeeId: string;
  hasUserAccount: boolean;
  invitation: InvitationSummary | null;
  viewerRole: OrganizationRole;
  workEmail: string;
  personalEmail: string | null;
}

export interface AcceptInviteFormProps {
  organizationName: string;
  employeeName: string;
  role: OrganizationRole;
}
