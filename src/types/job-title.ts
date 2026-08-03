export interface JobTitleRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobTitleInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type JobTitleUpdate = Partial<JobTitleInsert>;

export interface JobTitlesManagerProps {
  jobTitles: JobTitleRow[];
}

export interface JobTitleFormDialogProps {
  open: boolean;
  jobTitle: JobTitleRow | null;
  onClose: () => void;
  onSaved: () => void;
}
