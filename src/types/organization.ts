export interface OrganizationRow {
  [key: string]: unknown;
  id: string;
  name: string;
  slug: string;
  logo_path: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  country_code: string | null;
  timezone: string;
  working_days: number[];
  default_start_time: string | null;
  default_end_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationInsert {
  [key: string]: unknown;
  id?: string;
  name: string;
  slug: string;
  logo_path?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  country_code?: string | null;
  timezone?: string;
  working_days?: number[];
  default_start_time?: string | null;
  default_end_time?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type OrganizationUpdate = Partial<OrganizationInsert>;

export interface CompanySettingsFormProps {
  organization: OrganizationRow;
  logoUrl: string | null;
}
