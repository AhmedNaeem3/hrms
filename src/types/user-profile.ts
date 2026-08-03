export interface UserProfileRow {
  [key: string]: unknown;
  id: string;
  display_name: string | null;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserProfileInsert {
  [key: string]: unknown;
  id: string;
  display_name?: string | null;
  avatar_path?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type UserProfileUpdate = Partial<UserProfileInsert>;
