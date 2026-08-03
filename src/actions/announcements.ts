"use server";

import { revalidatePath } from "next/cache";

import { getOrganizationTimezone } from "@/actions/attendance";
import {
  ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES,
  ANNOUNCEMENTS_PAGE_SIZE,
  ANNOUNCEMENTS_WIDGET_LIMIT,
  MAX_ANNOUNCEMENT_IMAGE_FILE_BYTES,
  MAX_PINNED_ANNOUNCEMENTS,
} from "@/constants";
import { extractAnnouncementExcerpt, sanitizeAnnouncementBodyHtml } from "@/lib/announcements/sanitize";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership, requirePermission } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { AnnouncementDetail, AnnouncementFilters, AnnouncementListItem, AnnouncementRow } from "@/types/announcement";
import { zonedDatetimeLocalToUtcIso } from "@/utils/format-datetime";
import { canManageAnnouncements } from "@/utils/permissions";
import { announcementSchema, type AnnouncementInput } from "@/utils/validations";

const ANNOUNCEMENTS_PATH = "/announcements";
const DASHBOARD_PATH = "/dashboard";

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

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

async function lookupEntityNames(
  supabase: SupabaseServerClient,
  table: "departments" | "locations",
  ids: string[],
  organizationId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from(table)
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", ids)
    .overrideTypes<{ id: string; name: string }[], { merge: false }>();

  for (const row of data ?? []) {
    map.set(row.id, row.name);
  }
  return map;
}

async function toAnnouncementListItems(
  supabase: SupabaseServerClient,
  rows: AnnouncementRow[],
  organizationId: string,
): Promise<AnnouncementListItem[]> {
  const authorIds = [...new Set(rows.map((r) => r.author_employee_id).filter((v): v is string => v !== null))];
  const departmentIds = [...new Set(rows.map((r) => r.department_id).filter((v): v is string => v !== null))];
  const locationIds = [...new Set(rows.map((r) => r.location_id).filter((v): v is string => v !== null))];

  const [authorNames, departmentNames, locationNames] = await Promise.all([
    lookupEmployeeNames(supabase, authorIds, organizationId),
    lookupEntityNames(supabase, "departments", departmentIds, organizationId),
    lookupEntityNames(supabase, "locations", locationIds, organizationId),
  ]);

  return rows.map((row) => {
    const author = row.author_employee_id ? authorNames.get(row.author_employee_id) : undefined;
    return {
      id: row.id,
      title: row.title,
      excerpt: extractAnnouncementExcerpt(row.body),
      authorName: author?.name ?? "Unknown",
      authorAvatarUrl: getAvatarUrl(supabase, author?.avatarPath ?? null),
      visibilityScope: row.visibility_scope,
      departmentId: row.department_id,
      departmentName: row.department_id ? (departmentNames.get(row.department_id) ?? null) : null,
      locationId: row.location_id,
      locationName: row.location_id ? (locationNames.get(row.location_id) ?? null) : null,
      isPinned: row.is_pinned,
      status: row.status,
      publishedAt: row.published_at,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  });
}

function resolveTargetIds(input: AnnouncementInput): { departmentId: string | null; locationId: string | null } {
  return {
    departmentId: input.visibilityScope === "DEPARTMENT" ? input.departmentId : null,
    locationId: input.visibilityScope === "LOCATION" ? input.locationId : null,
  };
}

export async function listAnnouncements(
  organizationId: string,
  filters: AnnouncementFilters,
  page: number,
): Promise<{ items: AnnouncementListItem[]; totalCount: number; pageSize: number }> {
  const supabase = await createSupabaseServerClient();
  const pageSize = ANNOUNCEMENTS_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from("announcements").select("*", { count: "exact" }).eq("organization_id", organizationId);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.scope) query = query.eq("visibility_scope", filters.scope);

  const nowIso = new Date().toISOString();
  query = query.or(`status.neq.PUBLISHED,expires_at.is.null,expires_at.gt.${nowIso}`);

  query = query
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  const { data, count, error } = await query.overrideTypes<AnnouncementRow[], { merge: false }>();

  if (error || !data) {
    throw new Error("Could not load announcements.");
  }

  const items = await toAnnouncementListItems(supabase, data, organizationId);

  return { items, totalCount: count ?? 0, pageSize };
}

export async function getRecentAnnouncements(organizationId: string): Promise<AnnouncementListItem[]> {
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("status", "PUBLISHED")
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(ANNOUNCEMENTS_WIDGET_LIMIT)
    .overrideTypes<AnnouncementRow[], { merge: false }>();

  if (error || !data) return [];

  return toAnnouncementListItems(supabase, data, organizationId);
}

export async function getAnnouncementDetail(
  organizationId: string,
  announcementId: string,
  canManage: boolean,
): Promise<AnnouncementDetail | null> {
  const supabase = await createSupabaseServerClient();

  const { data: row } = await supabase
    .from("announcements")
    .select("*")
    .eq("id", announcementId)
    .eq("organization_id", organizationId)
    .maybeSingle<AnnouncementRow>();

  if (!row) return null;

  const [listItem] = await toAnnouncementListItems(supabase, [row], organizationId);

  return { ...listItem, body: row.body, canManage };
}

export async function listAnnouncementsAction(
  filters: AnnouncementFilters,
  page: number,
): Promise<ActionResult<{ items: AnnouncementListItem[]; totalCount: number; pageSize: number }>> {
  const { membership } = await requireOrganizationMembership();

  try {
    const data = await listAnnouncements(membership.organizationId, filters, page);
    return { success: true, data };
  } catch {
    return { success: false, message: "Could not load announcements. Please try again." };
  }
}

export async function createAnnouncementAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requirePermission(canManageAnnouncements);

  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const [authorEmployeeId, timezone] = await Promise.all([
    getCurrentEmployeeId(membership.organizationId, user.id),
    getOrganizationTimezone(membership.organizationId),
  ]);
  const { departmentId, locationId } = resolveTargetIds(parsed.data);

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      organization_id: membership.organizationId,
      title: parsed.data.title,
      body: sanitizeAnnouncementBodyHtml(parsed.data.body),
      author_employee_id: authorEmployeeId,
      visibility_scope: parsed.data.visibilityScope,
      department_id: departmentId,
      location_id: locationId,
      expires_at: parsed.data.expiresAt ? zonedDatetimeLocalToUtcIso(parsed.data.expiresAt, timezone) : null,
      status: "DRAFT",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.create",
    entityType: "announcement",
    entityId: data.id,
    afterValues: { title: parsed.data.title, visibility_scope: parsed.data.visibilityScope, status: "DRAFT" },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);

  return { success: true, data: { id: data.id } };
}

export async function updateAnnouncementAction(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);

  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("announcements")
    .select("title, body, visibility_scope, department_id, location_id, expires_at, status")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Announcement not found." };
  }

  if (before.status === "ARCHIVED") {
    return { success: false, message: "Archived announcements can no longer be edited." };
  }

  const timezone = await getOrganizationTimezone(membership.organizationId);
  const { departmentId, locationId } = resolveTargetIds(parsed.data);

  const { error } = await supabase
    .from("announcements")
    .update({
      title: parsed.data.title,
      body: sanitizeAnnouncementBodyHtml(parsed.data.body),
      visibility_scope: parsed.data.visibilityScope,
      department_id: departmentId,
      location_id: locationId,
      expires_at: parsed.data.expiresAt ? zonedDatetimeLocalToUtcIso(parsed.data.expiresAt, timezone) : null,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.update",
    entityType: "announcement",
    entityId: id,
    beforeValues: before,
    afterValues: { title: parsed.data.title, visibility_scope: parsed.data.visibilityScope },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);
  revalidatePath(`${ANNOUNCEMENTS_PATH}/${id}`);

  return { success: true };
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "image";
  return base.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-100);
}

export async function uploadAnnouncementImageAction(formData: FormData): Promise<ActionResult<{ url: string }>> {
  const { membership } = await requirePermission(canManageAnnouncements);

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "No file was provided." };
  }

  if (!ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES.includes(file.type as (typeof ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES)[number])) {
    return { success: false, message: "Unsupported file type. Use PNG, JPEG, or WebP." };
  }

  if (file.size > MAX_ANNOUNCEMENT_IMAGE_FILE_BYTES) {
    return { success: false, message: "Image is too large. Max size is 4MB." };
  }

  const path = `organizations/${membership.organizationId}/announcements/${crypto.randomUUID()}-${sanitizeFilename(file.name)}`;

  const supabase = await createSupabaseServerClient();

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { success: false, message: "Could not upload image. Please try again." };
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);

  return { success: true, data: { url: data.publicUrl } };
}

async function getAnnouncementForTransition(
  supabase: SupabaseServerClient,
  organizationId: string,
  id: string,
): Promise<{ status: AnnouncementRow["status"]; is_pinned: boolean } | null> {
  const { data, error } = await supabase
    .from("announcements")
    .select("status, is_pinned")
    .eq("id", id)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error || !data) return null;
  return data;
}

export async function publishAnnouncementAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);
  const supabase = await createSupabaseServerClient();

  const current = await getAnnouncementForTransition(supabase, membership.organizationId, id);
  if (!current) return { success: false, message: "Announcement not found." };
  if (current.status !== "DRAFT") {
    return { success: false, message: "Only draft announcements can be published." };
  }

  const { error } = await supabase
    .from("announcements")
    .update({ status: "PUBLISHED", published_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not publish the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.publish",
    entityType: "announcement",
    entityId: id,
    beforeValues: { status: "DRAFT" },
    afterValues: { status: "PUBLISHED" },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);
  revalidatePath(`${ANNOUNCEMENTS_PATH}/${id}`);
  revalidatePath(DASHBOARD_PATH);

  return { success: true };
}

export async function unpublishAnnouncementAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);
  const supabase = await createSupabaseServerClient();

  const current = await getAnnouncementForTransition(supabase, membership.organizationId, id);
  if (!current) return { success: false, message: "Announcement not found." };
  if (current.status !== "PUBLISHED") {
    return { success: false, message: "Only published announcements can be unpublished." };
  }

  const { error } = await supabase
    .from("announcements")
    .update({ status: "DRAFT", is_pinned: false })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not unpublish the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.unpublish",
    entityType: "announcement",
    entityId: id,
    beforeValues: { status: "PUBLISHED" },
    afterValues: { status: "DRAFT" },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);
  revalidatePath(`${ANNOUNCEMENTS_PATH}/${id}`);
  revalidatePath(DASHBOARD_PATH);

  return { success: true };
}

export async function archiveAnnouncementAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);
  const supabase = await createSupabaseServerClient();

  const current = await getAnnouncementForTransition(supabase, membership.organizationId, id);
  if (!current) return { success: false, message: "Announcement not found." };
  if (current.status === "ARCHIVED") {
    return { success: false, message: "This announcement is already archived." };
  }

  const { error } = await supabase
    .from("announcements")
    .update({ status: "ARCHIVED", is_pinned: false })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not archive the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.archive",
    entityType: "announcement",
    entityId: id,
    beforeValues: { status: current.status },
    afterValues: { status: "ARCHIVED" },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);
  revalidatePath(`${ANNOUNCEMENTS_PATH}/${id}`);
  revalidatePath(DASHBOARD_PATH);

  return { success: true };
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);
  const supabase = await createSupabaseServerClient();

  const current = await getAnnouncementForTransition(supabase, membership.organizationId, id);
  if (!current) return { success: false, message: "Announcement not found." };
  if (current.status !== "DRAFT") {
    return {
      success: false,
      message: "Only draft announcements can be deleted. Archive a published announcement instead.",
    };
  }

  const { error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not delete the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "announcement.delete",
    entityType: "announcement",
    entityId: id,
    beforeValues: { status: current.status },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);

  return { success: true };
}

export async function setAnnouncementPinnedAction(id: string, pinned: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageAnnouncements);
  const supabase = await createSupabaseServerClient();

  const current = await getAnnouncementForTransition(supabase, membership.organizationId, id);
  if (!current) return { success: false, message: "Announcement not found." };
  if (current.status !== "PUBLISHED") {
    return { success: false, message: "Only published announcements can be pinned." };
  }

  if (pinned && !current.is_pinned) {
    const { count } = await supabase
      .from("announcements")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", membership.organizationId)
      .eq("status", "PUBLISHED")
      .eq("is_pinned", true);

    if ((count ?? 0) >= MAX_PINNED_ANNOUNCEMENTS) {
      return {
        success: false,
        message: `You can pin up to ${MAX_PINNED_ANNOUNCEMENTS} announcements at once. Unpin one first.`,
      };
    }
  }

  const { error } = await supabase
    .from("announcements")
    .update({ is_pinned: pinned })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update the announcement. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: pinned ? "announcement.pin" : "announcement.unpin",
    entityType: "announcement",
    entityId: id,
    afterValues: { is_pinned: pinned },
  });

  revalidatePath(ANNOUNCEMENTS_PATH);
  revalidatePath(`${ANNOUNCEMENTS_PATH}/${id}`);
  revalidatePath(DASHBOARD_PATH);

  return { success: true };
}
