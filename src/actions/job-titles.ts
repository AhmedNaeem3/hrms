"use server";

import { revalidatePath } from "next/cache";

import { recordAuditLog } from "@/lib/audit/log";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { canAccessSettings } from "@/utils/permissions";
import { jobTitleSchema } from "@/utils/validations";

const SETTINGS_PATH = "/settings/job-titles";

export async function createJobTitle(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = jobTitleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("job_titles")
    .insert({
      organization_id: membership.organizationId,
      name: parsed.data.name,
      description: parsed.data.description,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create job title. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "job_title.create",
    entityType: "job_title",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function updateJobTitle(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = jobTitleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("job_titles")
    .select("name, description")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Job title not found." };
  }

  const { error } = await supabase
    .from("job_titles")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update job title. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "job_title.update",
    entityType: "job_title",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function setJobTitleActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("job_titles")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update job title. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "job_title.reactivate" : "job_title.deactivate",
    entityType: "job_title",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}
