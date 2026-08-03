export interface PlatformOwnerRow {
  [key: string]: unknown;
  id: string;
  email: string;
  created_at: string;
}

export interface PlatformOwnerInsert {
  [key: string]: unknown;
  id: string;
  email: string;
  created_at?: string;
}

export type PlatformOwnerUpdate = Partial<PlatformOwnerInsert>;
