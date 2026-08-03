import type { SetupInvitationStatus, SignupRequestStatus } from "@/enums";

export interface OrganizationOverviewRow {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  employeeCount: number;
  adminCount: number;
}

export interface SetupInvitationSummary {
  id: string;
  token: string;
  organizationNameHint: string | null;
  emailHint: string | null;
  status: SetupInvitationStatus;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
  link: string;
}

export interface SignupRequestSummary {
  id: string;
  organizationName: string;
  requesterFirstName: string;
  requesterLastName: string;
  requesterEmail: string;
  status: SignupRequestStatus;
  createdAt: string;
}

export const OWNER_ORGANIZATIONS_PAGE_SIZE = 20;

export interface OwnerDashboardProps {
  organizations: OrganizationOverviewRow[];
  organizationsTotalCount: number;
  organizationsPage: number;
  totalEmployees: number;
  totalAdmins: number;
  pendingSignupRequestCount: number;
}

export interface SignupRequestsPanelProps {
  signupRequests: SignupRequestSummary[];
}

export interface SetupInvitationsPanelProps {
  invitations: SetupInvitationSummary[];
  invitationsTotalCount: number;
}

export interface InviteOrganizationDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}
