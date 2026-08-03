import type { DocumentCategory } from "@/enums";

export interface EmployeeDocumentRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  employee_id: string;
  category: DocumentCategory;
  original_filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  uploaded_at: string;
  description: string | null;
}

export interface EmployeeDocumentInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  employee_id: string;
  category?: DocumentCategory;
  original_filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  uploaded_by?: string | null;
  uploaded_at?: string;
  description?: string | null;
}

export type EmployeeDocumentUpdate = Partial<EmployeeDocumentInsert>;

export interface EmployeeDocumentListItem {
  id: string;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  uploadedByName: string;
  uploadedAt: string;
  description: string | null;
  canDelete: boolean;
}

export interface EmployeeDocumentsTabProps {
  employeeId: string;
}

export interface DocumentUploadDialogProps {
  open: boolean;
  employeeId: string;
  onClose: () => void;
  onUploaded: () => void;
}
