import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { DialogTone, OrganizationRole, SkeletonVariant, StatusTone } from "@/enums";

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: ReactNode;
  actions?: ReactNode;
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  rows?: number;
  className?: string;
}

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  className?: string;
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface DrawerProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  widthClassName?: string;
}

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export interface PermissionGuardProps {
  allow: (role: OrganizationRole) => boolean;
  children: ReactNode;
  fallback?: ReactNode;
}

export interface FileUploaderProps {
  id: string;
  label: string;
  accept: string;
  maxSizeBytes: number;
  currentPreviewUrl?: string | null;
  error?: string;
  onFileSelect: (file: File | null) => void;
  hidePreview?: boolean;
}

export interface EntitySelectorProps {
  id: string;
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
  hasError?: boolean;
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  isLoading?: boolean;
  skeletonRowCount?: number;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  placeholder?: string;
  ariaLabel: string;
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterBarFilter {
  paramName: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface FilterBarProps {
  filters: FilterBarFilter[];
  children?: ReactNode;
}

export interface EmployeeAvatarProps {
  avatarUrl?: string | null;
  firstName: string;
  lastName: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export interface EmployeeSelectorProps {
  id: string;
  value: string | null;
  label?: string | null;
  onChange: (value: string | null, label: string | null) => void;
  excludeEmployeeId?: string;
  disabled?: boolean;
  placeholder?: string;
  hasError?: boolean;
  managersOnly?: boolean;
}

export interface ManagerPickerProps {
  id: string;
  value: string | null;
  label?: string | null;
  onChange: (value: string | null, label: string | null) => void;
  excludeEmployeeId?: string;
  disabled?: boolean;
  hasError?: boolean;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string> {
  id?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  hasError?: boolean;
  className?: string;
}

export interface OptionRow {
  id: string;
  name: string;
}
