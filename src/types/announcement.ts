import type { AnnouncementScope, AnnouncementStatus } from "@/enums";

export interface AnnouncementRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  title: string;
  body: string;
  author_employee_id: string | null;
  visibility_scope: AnnouncementScope;
  department_id: string | null;
  location_id: string | null;
  is_pinned: boolean;
  status: AnnouncementStatus;
  published_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  title: string;
  body: string;
  author_employee_id?: string | null;
  visibility_scope: AnnouncementScope;
  department_id?: string | null;
  location_id?: string | null;
  is_pinned?: boolean;
  status?: AnnouncementStatus;
  published_at?: string | null;
  expires_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type AnnouncementUpdate = Partial<AnnouncementInsert>;

export interface AnnouncementListItem {
  id: string;
  title: string;
  excerpt: string;
  authorName: string;
  authorAvatarUrl: string | null;
  visibilityScope: AnnouncementScope;
  departmentId: string | null;
  departmentName: string | null;
  locationId: string | null;
  locationName: string | null;
  isPinned: boolean;
  status: AnnouncementStatus;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface AnnouncementDetail extends AnnouncementListItem {
  body: string;
  canManage: boolean;
}

export interface AnnouncementFilters {
  status?: AnnouncementStatus;
  scope?: AnnouncementScope;
}

export interface AnnouncementFormValues {
  title: string;
  body: string;
  visibilityScope: AnnouncementScope;
  departmentId: string | null;
  locationId: string | null;
  expiresAt: string | null;
}

export interface AnnouncementComposerFormProps {
  mode: "create" | "edit";
  announcement?: AnnouncementDetail;
  organizationTimezone: string;
}

export interface AnnouncementCardProps {
  announcement: AnnouncementListItem;
  showStatus?: boolean;
}

export interface AnnouncementScopeBadgeProps {
  scope: AnnouncementScope;
  className?: string;
}

export interface RecentAnnouncementsWidgetProps {
  announcements: AnnouncementListItem[];
}

export interface AnnouncementsPagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export interface UseAnnouncementsInitialData {
  items: AnnouncementListItem[];
  totalCount: number;
  pageSize: number;
}

export interface UseAnnouncementsResult {
  announcements: AnnouncementListItem[];
  loading: boolean;
  error: string | null;
  retry: () => void;
  page: number;
  setPage: (targetPage: number) => void;
  pagination: AnnouncementsPagination;
  status: AnnouncementStatus | null;
  setStatus: (value: AnnouncementStatus | null) => void;
  scope: AnnouncementScope | null;
  setScope: (value: AnnouncementScope | null) => void;
}
