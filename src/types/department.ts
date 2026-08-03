export interface DepartmentRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  code: string | null;
  description: string | null;
  department_head_employee_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DepartmentInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  department_head_employee_id?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type DepartmentUpdate = Partial<DepartmentInsert>;

export interface DepartmentsManagerProps {
  departments: DepartmentRow[];
}

export interface DepartmentFormDialogProps {
  open: boolean;
  department: DepartmentRow | null;
  onClose: () => void;
  onSaved: () => void;
}
