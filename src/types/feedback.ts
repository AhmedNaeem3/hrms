import type { FeedbackCommentStatus, FeedbackStatus, FeedbackType, FeedbackVisibility } from "@/enums";

export interface FeedbackTagRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeedbackTagInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  name: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type FeedbackTagUpdate = Partial<FeedbackTagInsert>;

export interface FeedbackEntryRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  from_employee_id: string;
  to_employee_id: string;
  feedback_type: FeedbackType;
  visibility: FeedbackVisibility;
  message_body: string;
  related_reference: string | null;
  status: FeedbackStatus;
  created_at: string;
  updated_at: string;
}

export interface FeedbackEntryInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  from_employee_id: string;
  to_employee_id: string;
  feedback_type: FeedbackType;
  visibility: FeedbackVisibility;
  message_body: string;
  related_reference?: string | null;
  status?: FeedbackStatus;
  created_at?: string;
  updated_at?: string;
}

export type FeedbackEntryUpdate = Partial<FeedbackEntryInsert>;

export interface FeedbackEntryTagRow {
  [key: string]: unknown;
  organization_id: string;
  feedback_entry_id: string;
  tag_id: string;
}

export type FeedbackEntryTagInsert = FeedbackEntryTagRow;

export interface FeedbackCommentRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  feedback_entry_id: string;
  parent_comment_id: string | null;
  author_employee_id: string;
  body: string;
  status: FeedbackCommentStatus;
  created_at: string;
  updated_at: string;
}

export interface FeedbackCommentInsert {
  [key: string]: unknown;
  id?: string;
  organization_id: string;
  feedback_entry_id: string;
  parent_comment_id?: string | null;
  author_employee_id: string;
  body: string;
  status?: FeedbackCommentStatus;
  created_at?: string;
  updated_at?: string;
}

export type FeedbackCommentUpdate = Partial<FeedbackCommentInsert>;

export interface FeedbackThanksRow {
  [key: string]: unknown;
  id: string;
  organization_id: string;
  feedback_entry_id: string;
  employee_id: string;
  created_at: string;
}

export type FeedbackThanksInsert = Omit<FeedbackThanksRow, "id" | "created_at"> & {
  [key: string]: unknown;
  id?: string;
  created_at?: string;
};


export interface FeedbackTagOption {
  id: string;
  name: string;
}

export interface FeedbackEntryListItem {
  id: string;
  fromEmployeeId: string;
  fromEmployeeName: string;
  fromEmployeeAvatarUrl: string | null;
  toEmployeeId: string;
  toEmployeeName: string;
  toEmployeeAvatarUrl: string | null;
  feedbackType: FeedbackType;
  visibility: FeedbackVisibility;
  excerpt: string;
  tags: FeedbackTagOption[];
  relatedReference: string | null;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  thanksCount: number;
  thankedByViewer: boolean;
  canEdit: boolean;
  canManage: boolean;
}

export interface FeedbackEntryDetail extends FeedbackEntryListItem {
  messageBody: string;
}

export interface UseFeedbackFeedInitialData {
  items: FeedbackEntryListItem[];
  totalCount: number;
  pageSize: number;
}

export interface FeedbackListFilters {
  toEmployeeId?: string;
  fromEmployeeId?: string;
  visibility?: FeedbackVisibility;
  type?: FeedbackType;
}

export interface FeedbackCommentItem {
  id: string;
  feedbackEntryId: string;
  parentCommentId: string | null;
  authorEmployeeId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  body: string;
  status: FeedbackCommentStatus;
  createdAt: string;
  updatedAt: string;
  canEditOrDelete: boolean;
  canModerate: boolean;
}

export interface FeedbackTagListItem {
  id: string;
  name: string;
  isActive: boolean;
}


export interface FeedbackVolumeByType {
  feedbackType: FeedbackType;
  entryCount: number;
}

export interface FeedbackTagDistributionItem {
  tagId: string;
  tagName: string;
  usageCount: number;
}

export interface FeedbackTopRecognizedItem {
  employeeId: string;
  employeeName: string;
  employeeAvatarUrl: string | null;
  recognitionCount: number;
}

export interface FeedbackAnalyticsData {
  volumeByType: FeedbackVolumeByType[];
  tagDistribution: FeedbackTagDistributionItem[];
  topRecognized: FeedbackTopRecognizedItem[];
}
