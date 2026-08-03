export interface LocationRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  address: string | null;
  city: string | null;
  country_code: string | null;
  timezone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LocationInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  country_code?: string | null;
  timezone?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type LocationUpdate = Partial<LocationInsert>;

export interface LocationsManagerProps {
  locations: LocationRow[];
}

export interface LocationFormDialogProps {
  open: boolean;
  location: LocationRow | null;
  onClose: () => void;
  onSaved: () => void;
}
