"use server";

import { revalidatePath } from "next/cache";

import { FEEDBACK_COMMENTS_PAGE_SIZE, FEEDBACK_EDIT_WINDOW_HOURS, FEEDBACK_PAGE_SIZE } from "@/constants";
import type { OrganizationRole } from "@/enums";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { extractFeedbackExcerpt, sanitizeFeedbackMessageHtml } from "@/lib/feedback/sanitize";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type {
  FeedbackAnalyticsData,
  FeedbackCommentItem,
  FeedbackCommentRow,
  FeedbackEntryDetail,
  FeedbackEntryListItem,
  FeedbackEntryRow,
  FeedbackListFilters,
  FeedbackTagListItem,
  FeedbackTagOption,
  FeedbackTagRow,
  FeedbackTopRecognizedItem,
} from "@/types/feedback";
import { canManageFeedbackTags, canViewFeedbackAnalytics, isAdminOrHr } from "@/utils/permissions";
import {
  createFeedbackEntrySchema,
  feedbackCommentSchema,
  feedbackModerationReasonSchema,
  feedbackTagSchema,
  updateFeedbackCommentSchema,
  updateFeedbackEntrySchema,
} from "@/utils/validations";

const FEEDBACK_PATH = "/feedback";
const FEEDBACK_TAGS_SETTINGS_PATH = "/settings/feedback-tags";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;
type Viewer = { employeeId: string | null; role: OrganizationRole };

function isWithinEditWindow(createdAtIso: string): boolean {
  return Date.now() - new Date(createdAtIso).getTime() < FEEDBACK_EDIT_WINDOW_HOURS * 60 * 60 * 1000;
}

function getAvatarUrl(supabase: SupabaseServerClient, avatarPath: string | null): string | null {
  if (!avatarPath) return null;
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(avatarPath).data.publicUrl;
}

async function lookupEmployeeNames(
  supabase: SupabaseServerClient,
  ids: string[],
  organizationId: string,
): Promise<Map<string, { name: string; avatarPath: string | null }>> {
  const map = new Map<string, { name: string; avatarPath: string | null }>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from("employees")
    .select("id, first_name, last_name, avatar_path")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; first_name: string; last_name: string; avatar_path: string | null }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, { name: `${row.first_name} ${row.last_name}`, avatarPath: row.avatar_path });
  }
  return map;
}

async function lookupTagsByEntry(
  supabase: SupabaseServerClient,
  entryIds: string[],
  organizationId: string,
): Promise<Map<string, FeedbackTagOption[]>> {
  const map = new Map<string, FeedbackTagOption[]>();
  if (entryIds.length === 0) return map;

  const { data: links } = await supabase
    .from("feedback_entry_tags")
    .select("feedback_entry_id, tag_id")
    .eq("organization_id", organizationId)
    .in("feedback_entry_id", entryIds)
    .overrideTypes<{ feedback_entry_id: string; tag_id: string }[], { merge: false }>();

  const tagIds = [...new Set((links ?? []).map((l) => l.tag_id))];
  if (tagIds.length === 0) return map;

  const { data: tags } = await supabase
    .from("feedback_tags")
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", tagIds)
    .overrideTypes<{ id: string; name: string }[], { merge: false }>();

  const tagNameMap = new Map((tags ?? []).map((t) => [t.id, t.name]));

  for (const link of links ?? []) {
    const name = tagNameMap.get(link.tag_id);
    if (!name) continue;
    const existing = map.get(link.feedback_entry_id) ?? [];
    existing.push({ id: link.tag_id, name });
    map.set(link.feedback_entry_id, existing);
  }

  return map;
}

async function toFeedbackEntryListItems(
  supabase: SupabaseServerClient,
  rows: FeedbackEntryRow[],
  organizationId: string,
  viewer: Viewer,
): Promise<FeedbackEntryListItem[]> {
  if (rows.length === 0) return [];

  const employeeIds = [...new Set(rows.flatMap((r) => [r.from_employee_id, r.to_employee_id]))];
  const entryIds = rows.map((r) => r.id);

  const [employeeNames, tagsByEntry, engagement] = await Promise.all([
    lookupEmployeeNames(supabase, employeeIds, organizationId),
    lookupTagsByEntry(supabase, entryIds, organizationId),
    supabase.rpc("fn_feedback_engagement", { p_entry_ids: entryIds, p_viewer_employee_id: viewer.employeeId }),
  ]);

  const engagementMap = new Map((engagement.data ?? []).map((row) => [row.feedback_entry_id, row]));
  const isManaging = viewer.role === "ADMIN" || viewer.role === "HR";

  return rows.map((row) => {
    const from = employeeNames.get(row.from_employee_id);
    const to = employeeNames.get(row.to_employee_id);
    const rowEngagement = engagementMap.get(row.id);

    return {
      id: row.id,
      fromEmployeeId: row.from_employee_id,
      fromEmployeeName: from?.name ?? "Unknown",
      fromEmployeeAvatarUrl: getAvatarUrl(supabase, from?.avatarPath ?? null),
      toEmployeeId: row.to_employee_id,
      toEmployeeName: to?.name ?? "Unknown",
      toEmployeeAvatarUrl: getAvatarUrl(supabase, to?.avatarPath ?? null),
      feedbackType: row.feedback_type,
      visibility: row.visibility,
      excerpt: extractFeedbackExcerpt(row.message_body),
      tags: tagsByEntry.get(row.id) ?? [],
      relatedReference: row.related_reference,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      commentCount: Number(rowEngagement?.comment_count ?? 0),
      thanksCount: Number(rowEngagement?.thanks_count ?? 0),
      thankedByViewer: rowEngagement?.thanked_by_viewer ?? false,
      canEdit: viewer.employeeId === row.from_employee_id && row.status === "ACTIVE" && isWithinEditWindow(row.created_at),
      canManage: isManaging,
    };
  });
}

export async function listFeedbackEntries(
  organizationId: string,
  filters: FeedbackListFilters,
  page: number,
  viewer: Viewer,
): Promise<{ items: FeedbackEntryListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = FEEDBACK_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("feedback_entries")
    .select("*", { count: "exact" })
    .eq("organization_id", organizationId)
    .eq("status", "ACTIVE");

  if (filters.toEmployeeId) query = query.eq("to_employee_id", filters.toEmployeeId);
  if (filters.fromEmployeeId) query = query.eq("from_employee_id", filters.fromEmployeeId);
  if (filters.visibility) query = query.eq("visibility", filters.visibility);
  if (filters.type) query = query.eq("feedback_type", filters.type);

  query = query.order("created_at", { ascending: false }).range(from, to);

  const { data, count, error } = await query.overrideTypes<FeedbackEntryRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load feedback.");
  }

  const items = await toFeedbackEntryListItems(supabase, data, organizationId, viewer);

  return { items, totalCount: count ?? 0, pageSize };
}

export async function getFeedbackEntryDetail(
  organizationId: string,
  entryId: string,
  viewer: Viewer & { userId: string },
): Promise<FeedbackEntryDetail | null> {
  const supabase = await createSupabaseServerClient();

  const { data: row } = await supabase
    .from("feedback_entries")
    .select("*")
    .eq("id", entryId)
    .eq("organization_id", organizationId)
    .maybeSingle<FeedbackEntryRow>();

  if (!row) return null;

  const [listItem] = await toFeedbackEntryListItems(supabase, [row], organizationId, viewer);

  const isManaging = viewer.role === "ADMIN" || viewer.role === "HR";
  const isParty = viewer.employeeId === row.from_employee_id || viewer.employeeId === row.to_employee_id;
  if (isManaging && !isParty && row.visibility !== "PUBLIC") {
    await recordAuditLog({
      organizationId,
      actorUserId: viewer.userId,
      action: "feedback.admin_view",
      entityType: "feedback_entry",
      entityId: entryId,
      afterValues: { visibility: row.visibility, feedback_type: row.feedback_type },
    });
  }

  return { ...listItem, messageBody: row.message_body };
}

export async function listRecognitionFeedAction(
  filters: Pick<FeedbackListFilters, "type">,
  page: number,
): Promise<ActionResult<{ items: FeedbackEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  try {
    const data = await listFeedbackEntries(
      membership.organizationId,
      { visibility: "PUBLIC", type: filters.type },
      page,
      { employeeId: viewerEmployeeId, role: membership.role },
    );
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load the recognition feed. Please try again." };
  }
}

export async function listMyGivenFeedbackAction(
  page: number,
): Promise<ActionResult<{ items: FeedbackEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  if (!viewerEmployeeId) {
    return { success: true, data: { items: [], totalCount: 0, pageSize: FEEDBACK_PAGE_SIZE } };
  }

  try {
    const data = await listFeedbackEntries(membership.organizationId, { fromEmployeeId: viewerEmployeeId }, page, {
      employeeId: viewerEmployeeId,
      role: membership.role,
    });
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load your given feedback. Please try again." };
  }
}

export async function listMyReceivedFeedbackAction(
  page: number,
): Promise<ActionResult<{ items: FeedbackEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  if (!viewerEmployeeId) {
    return { success: true, data: { items: [], totalCount: 0, pageSize: FEEDBACK_PAGE_SIZE } };
  }

  try {
    const data = await listFeedbackEntries(membership.organizationId, { toEmployeeId: viewerEmployeeId }, page, {
      employeeId: viewerEmployeeId,
      role: membership.role,
    });
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load your received feedback. Please try again." };
  }
}

export async function listEmployeeFeedbackAction(
  employeeId: string,
  page: number,
): Promise<ActionResult<{ items: FeedbackEntryListItem[]; totalCount: number; pageSize: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  try {
    const data = await listFeedbackEntries(membership.organizationId, { toEmployeeId: employeeId }, page, {
      employeeId: viewerEmployeeId,
      role: membership.role,
    });
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load feedback. Please try again." };
  }
}

export async function getFeedbackEntryDetailAction(entryId: string): Promise<ActionResult<FeedbackEntryDetail>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  const detail = await getFeedbackEntryDetail(membership.organizationId, entryId, {
    employeeId: viewerEmployeeId,
    role: membership.role,
    userId: user.id,
  });

  if (!detail) {
    return { success: false, message: "Feedback not found." };
  }

  return { success: true, data: detail };
}

export async function createFeedbackEntryAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = createFeedbackEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const fromEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!fromEmployeeId) {
    return { success: false, message: "No employee record is linked to your account." };
  }

  if (fromEmployeeId === parsed.data.toEmployeeId) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: { toEmployeeId: ["You cannot give feedback to yourself."] },
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("feedback_entries")
    .insert({
      organization_id: membership.organizationId,
      from_employee_id: fromEmployeeId,
      to_employee_id: parsed.data.toEmployeeId,
      feedback_type: parsed.data.feedbackType,
      visibility: parsed.data.visibility,
      message_body: sanitizeFeedbackMessageHtml(parsed.data.messageBody),
      related_reference: parsed.data.relatedReference,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Failed to create feedback entry", error);
    return { success: false, message: "Could not submit feedback. Please try again." };
  }

  if (parsed.data.tagIds.length > 0) {
    const { error: tagError } = await supabase.from("feedback_entry_tags").insert(
      parsed.data.tagIds.map((tagId) => ({
        organization_id: membership.organizationId,
        feedback_entry_id: data.id,
        tag_id: tagId,
      })),
    );
    if (tagError) {
      console.error("Failed to attach feedback tags", tagError);
    }
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback.create",
    entityType: "feedback_entry",
    entityId: data.id,
    afterValues: {
      to_employee_id: parsed.data.toEmployeeId,
      feedback_type: parsed.data.feedbackType,
      visibility: parsed.data.visibility,
    },
  });

  revalidatePath(FEEDBACK_PATH);
  revalidatePath(`/people/${parsed.data.toEmployeeId}`);

  return { success: true, data: { id: data.id } };
}

export async function updateFeedbackEntryAction(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = updateFeedbackEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("feedback_entries")
    .select("from_employee_id, message_body, related_reference, status, created_at")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Feedback not found." };
  }

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (viewerEmployeeId !== before.from_employee_id) {
    return { success: false, message: "Only the author can edit this feedback." };
  }
  if (before.status !== "ACTIVE") {
    return { success: false, message: "Archived feedback can no longer be edited." };
  }
  if (!isWithinEditWindow(before.created_at)) {
    return { success: false, message: `Feedback can only be edited within ${FEEDBACK_EDIT_WINDOW_HOURS} hours of submission.` };
  }

  const { error } = await supabase
    .from("feedback_entries")
    .update({
      message_body: sanitizeFeedbackMessageHtml(parsed.data.messageBody),
      related_reference: parsed.data.relatedReference,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update feedback. Please try again." };
  }

  await supabase.from("feedback_entry_tags").delete().eq("feedback_entry_id", id).eq("organization_id", membership.organizationId);
  if (parsed.data.tagIds.length > 0) {
    await supabase.from("feedback_entry_tags").insert(
      parsed.data.tagIds.map((tagId) => ({ organization_id: membership.organizationId, feedback_entry_id: id, tag_id: tagId })),
    );
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback.update",
    entityType: "feedback_entry",
    entityId: id,
    beforeValues: { message_body: before.message_body, related_reference: before.related_reference },
    afterValues: { related_reference: parsed.data.relatedReference },
  });

  revalidatePath(FEEDBACK_PATH);
  revalidatePath(`${FEEDBACK_PATH}/${id}`);

  return { success: true };
}

export async function retractFeedbackEntryAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data: entry, error } = await supabase
    .from("feedback_entries")
    .select("from_employee_id, status, created_at")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (error || !entry) return { success: false, message: "Feedback not found." };

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (viewerEmployeeId !== entry.from_employee_id) {
    return { success: false, message: "Only the author can retract this feedback." };
  }
  if (entry.status !== "ACTIVE") {
    return { success: false, message: "This feedback has already been archived." };
  }
  if (!isWithinEditWindow(entry.created_at)) {
    return { success: false, message: `Feedback can only be retracted within ${FEEDBACK_EDIT_WINDOW_HOURS} hours of submission.` };
  }

  const { error: updateError } = await supabase
    .from("feedback_entries")
    .update({ status: "ARCHIVED" })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (updateError) return { success: false, message: "Could not retract feedback. Please try again." };

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback.retract",
    entityType: "feedback_entry",
    entityId: id,
    beforeValues: { status: "ACTIVE" },
    afterValues: { status: "ARCHIVED" },
  });

  revalidatePath(FEEDBACK_PATH);
  revalidatePath(`${FEEDBACK_PATH}/${id}`);

  return { success: true };
}

export async function moderateFeedbackEntryAction(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(isAdminOrHr);

  const parsed = feedbackModerationReasonSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: entry, error } = await supabase
    .from("feedback_entries")
    .select("status")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (error || !entry) return { success: false, message: "Feedback not found." };
  if (entry.status !== "ACTIVE") return { success: false, message: "This feedback has already been archived." };

  const { error: updateError } = await supabase
    .from("feedback_entries")
    .update({ status: "ARCHIVED" })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (updateError) return { success: false, message: "Could not archive this feedback. Please try again." };

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback.moderate_archive",
    entityType: "feedback_entry",
    entityId: id,
    beforeValues: { status: "ACTIVE" },
    afterValues: { status: "ARCHIVED", reason: parsed.data.reason },
  });

  revalidatePath(FEEDBACK_PATH);
  revalidatePath(`${FEEDBACK_PATH}/${id}`);

  return { success: true };
}

export async function toggleFeedbackThanksAction(
  entryId: string,
): Promise<ActionResult<{ thanked: boolean; thanksCount: number }>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (!viewerEmployeeId) {
    return { success: false, message: "No employee record is linked to your account." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("feedback_thanks")
    .select("id")
    .eq("feedback_entry_id", entryId)
    .eq("employee_id", viewerEmployeeId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("feedback_thanks").delete().eq("id", existing.id);
    if (error) return { success: false, message: "Could not update. Please try again." };
  } else {
    const { error } = await supabase.from("feedback_thanks").insert({
      organization_id: membership.organizationId,
      feedback_entry_id: entryId,
      employee_id: viewerEmployeeId,
    });
    if (error) return { success: false, message: "Could not update. Please try again." };
  }

  const { count } = await supabase
    .from("feedback_thanks")
    .select("id", { count: "exact", head: true })
    .eq("feedback_entry_id", entryId);

  revalidatePath(FEEDBACK_PATH);
  revalidatePath(`${FEEDBACK_PATH}/${entryId}`);

  return { success: true, data: { thanked: !existing, thanksCount: count ?? 0 } };
}

async function toFeedbackCommentItems(
  supabase: SupabaseServerClient,
  rows: FeedbackCommentRow[],
  organizationId: string,
  viewer: Viewer,
): Promise<FeedbackCommentItem[]> {
  if (rows.length === 0) return [];

  const authorIds = [...new Set(rows.map((r) => r.author_employee_id))];
  const authorNames = await lookupEmployeeNames(supabase, authorIds, organizationId);
  const isManaging = viewer.role === "ADMIN" || viewer.role === "HR";

  return rows.map((row) => {
    const author = authorNames.get(row.author_employee_id);
    const isSelf = viewer.employeeId === row.author_employee_id;

    return {
      id: row.id,
      feedbackEntryId: row.feedback_entry_id,
      parentCommentId: row.parent_comment_id,
      authorEmployeeId: row.author_employee_id,
      authorName: author?.name ?? "Unknown",
      authorAvatarUrl: getAvatarUrl(supabase, author?.avatarPath ?? null),
      body: row.body,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      canEditOrDelete: isSelf && row.status === "ACTIVE" && isWithinEditWindow(row.created_at),
      canModerate: isManaging && row.status === "ACTIVE",
    };
  });
}

export async function listFeedbackCommentsAction(feedbackEntryId: string): Promise<ActionResult<FeedbackCommentItem[]>> {
  const { user, membership } = await requireOrganizationMembership();
  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("feedback_comments")
    .select("*")
    .eq("feedback_entry_id", feedbackEntryId)
    .eq("organization_id", membership.organizationId)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: true })
    .limit(FEEDBACK_COMMENTS_PAGE_SIZE)
    .overrideTypes<FeedbackCommentRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load comments. Please try again." };
  }

  const items = await toFeedbackCommentItems(supabase, data ?? [], membership.organizationId, {
    employeeId: viewerEmployeeId,
    role: membership.role,
  });

  return { success: true, data: items };
}

export async function createFeedbackCommentAction(
  feedbackEntryId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const { membership } = await requireOrganizationMembership();

  const parsed = feedbackCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc("fn_create_feedback_comment", {
    p_organization_id: membership.organizationId,
    p_feedback_entry_id: feedbackEntryId,
    p_parent_comment_id: parsed.data.parentCommentId,
    p_body: parsed.data.body,
  });

  if (error || !data) {
    return { success: false, message: error?.message || "Could not post your comment. Please try again." };
  }

  revalidatePath(`${FEEDBACK_PATH}/${feedbackEntryId}`);

  return { success: true, data: { id: data.id } };
}

export async function updateFeedbackCommentAction(commentId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();

  const parsed = updateFeedbackCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: comment, error } = await supabase
    .from("feedback_comments")
    .select("author_employee_id, status, created_at, feedback_entry_id")
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (error || !comment) return { success: false, message: "Comment not found." };

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (viewerEmployeeId !== comment.author_employee_id) {
    return { success: false, message: "Only the comment's author can edit it." };
  }
  if (comment.status !== "ACTIVE") return { success: false, message: "This comment has been removed." };
  if (!isWithinEditWindow(comment.created_at)) {
    return { success: false, message: `Comments can only be edited within ${FEEDBACK_EDIT_WINDOW_HOURS} hours of posting.` };
  }

  const { error: updateError } = await supabase
    .from("feedback_comments")
    .update({ body: parsed.data.body })
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId);

  if (updateError) return { success: false, message: "Could not update your comment. Please try again." };

  revalidatePath(`${FEEDBACK_PATH}/${comment.feedback_entry_id}`);

  return { success: true };
}

export async function deleteFeedbackCommentAction(commentId: string): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();
  const supabase = await createSupabaseServerClient();

  const { data: comment, error } = await supabase
    .from("feedback_comments")
    .select("author_employee_id, status, created_at, feedback_entry_id")
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (error || !comment) return { success: false, message: "Comment not found." };

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  if (viewerEmployeeId !== comment.author_employee_id) {
    return { success: false, message: "Only the comment's author can delete it." };
  }
  if (comment.status !== "ACTIVE") return { success: false, message: "This comment has already been removed." };
  if (!isWithinEditWindow(comment.created_at)) {
    return { success: false, message: `Comments can only be deleted within ${FEEDBACK_EDIT_WINDOW_HOURS} hours of posting.` };
  }

  const { error: updateError } = await supabase
    .from("feedback_comments")
    .update({ status: "DELETED" })
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId);

  if (updateError) return { success: false, message: "Could not delete your comment. Please try again." };

  await supabase
    .from("feedback_comments")
    .update({ status: "DELETED" })
    .eq("parent_comment_id", commentId)
    .eq("organization_id", membership.organizationId);

  revalidatePath(`${FEEDBACK_PATH}/${comment.feedback_entry_id}`);

  return { success: true };
}

export async function moderateFeedbackCommentAction(commentId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(isAdminOrHr);

  const parsed = feedbackModerationReasonSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: comment, error } = await supabase
    .from("feedback_comments")
    .select("status, feedback_entry_id")
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (error || !comment) return { success: false, message: "Comment not found." };
  if (comment.status !== "ACTIVE") return { success: false, message: "This comment has already been removed." };

  const { error: updateError } = await supabase
    .from("feedback_comments")
    .update({ status: "DELETED" })
    .eq("id", commentId)
    .eq("organization_id", membership.organizationId);

  if (updateError) return { success: false, message: "Could not remove this comment. Please try again." };

  await supabase
    .from("feedback_comments")
    .update({ status: "DELETED" })
    .eq("parent_comment_id", commentId)
    .eq("organization_id", membership.organizationId);

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback_comment.moderate_remove",
    entityType: "feedback_comment",
    entityId: commentId,
    beforeValues: { status: "ACTIVE" },
    afterValues: { status: "DELETED", reason: parsed.data.reason },
  });

  revalidatePath(`${FEEDBACK_PATH}/${comment.feedback_entry_id}`);

  return { success: true };
}

export async function listFeedbackTags(organizationId: string): Promise<FeedbackTagListItem[]> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("feedback_tags")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name")
    .overrideTypes<FeedbackTagRow[], { merge: false }>();

  return (data ?? []).map((row) => ({ id: row.id, name: row.name, isActive: row.is_active }));
}

export async function listActiveFeedbackTagsAction(): Promise<ActionResult<FeedbackTagListItem[]>> {
  const { membership } = await requireOrganizationMembership();
  const tags = await listFeedbackTags(membership.organizationId);
  return { success: true, data: tags.filter((tag) => tag.isActive) };
}

export async function createFeedbackTag(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageFeedbackTags);

  const parsed = feedbackTagSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("feedback_tags")
    .insert({ organization_id: membership.organizationId, name: parsed.data.name })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create tag. It may already exist." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback_tag.create",
    entityType: "feedback_tag",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(FEEDBACK_TAGS_SETTINGS_PATH);

  return { success: true };
}

export async function updateFeedbackTag(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageFeedbackTags);

  const parsed = feedbackTagSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("feedback_tags")
    .select("name")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Tag not found." };
  }

  const { error } = await supabase
    .from("feedback_tags")
    .update({ name: parsed.data.name })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update tag. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "feedback_tag.update",
    entityType: "feedback_tag",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(FEEDBACK_TAGS_SETTINGS_PATH);

  return { success: true };
}

export async function setFeedbackTagActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageFeedbackTags);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("feedback_tags")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update tag. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "feedback_tag.reactivate" : "feedback_tag.deactivate",
    entityType: "feedback_tag",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(FEEDBACK_TAGS_SETTINGS_PATH);

  return { success: true };
}

export async function getFeedbackAnalyticsAction(): Promise<ActionResult<FeedbackAnalyticsData>> {
  const { membership } = await requirePermission(canViewFeedbackAnalytics);
  const supabase = await createSupabaseServerClient();

  const [volumeResult, tagResult, topResult] = await Promise.all([
    supabase.rpc("fn_feedback_volume_by_type", { p_organization_id: membership.organizationId }),
    supabase.rpc("fn_feedback_tag_distribution", { p_organization_id: membership.organizationId }),
    supabase.rpc("fn_feedback_top_recognized", { p_organization_id: membership.organizationId, p_limit: 5 }),
  ]);

  const topEmployeeIds = (topResult.data ?? []).map((row) => row.employee_id);
  const employeeNames = await lookupEmployeeNames(supabase, topEmployeeIds, membership.organizationId);

  const topRecognized: FeedbackTopRecognizedItem[] = (topResult.data ?? []).map((row) => {
    const employee = employeeNames.get(row.employee_id);
    return {
      employeeId: row.employee_id,
      employeeName: employee?.name ?? "Unknown",
      employeeAvatarUrl: getAvatarUrl(supabase, employee?.avatarPath ?? null),
      recognitionCount: Number(row.recognition_count),
    };
  });

  return {
    success: true,
    data: {
      volumeByType: (volumeResult.data ?? []).map((row) => ({
        feedbackType: row.feedback_type,
        entryCount: Number(row.entry_count),
      })),
      tagDistribution: (tagResult.data ?? []).map((row) => ({
        tagId: row.tag_id,
        tagName: row.tag_name,
        usageCount: Number(row.usage_count),
      })),
      topRecognized,
    },
  };
}
