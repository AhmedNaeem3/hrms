import type { SignupRequestStatus } from "@/enums";

export interface SignupRequestRow {
  [key: string]: unknown;
  id: string;
  organization_name: string;
  requester_first_name: string;
  requester_last_name: string;
  requester_email: string;
  status: SignupRequestStatus;
  reviewed_at: string | null;
  reviewed_by: string | null;
  resulting_setup_invitation_id: string | null;
  created_at: string;
}

export interface SignupRequestInsert {
  [key: string]: unknown;
  id?: string;
  organization_name: string;
  requester_first_name: string;
  requester_last_name: string;
  requester_email: string;
  status?: SignupRequestStatus;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  resulting_setup_invitation_id?: string | null;
  created_at?: string;
}

export type SignupRequestUpdate = Partial<SignupRequestInsert>;
