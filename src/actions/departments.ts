"use server";

import { revalidatePath } from "next/cache";

import { recordAuditLog } from "@/lib/audit/log";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { canAccessSettings } from "@/utils/permissions";
import { departmentSchema } from "@/utils/validations";

const SETTINGS_PATH = "/settings/departments";

export async function createDepartment(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = departmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("departments")
    .insert({
      organization_id: membership.organizationId,
      name: parsed.data.name,
      code: parsed.data.code,
      description: parsed.data.description,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create department. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "department.create",
    entityType: "department",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function updateDepartment(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = departmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("departments")
    .select("name, code, description")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Department not found." };
  }

  const { error } = await supabase
    .from("departments")
    .update({
      name: parsed.data.name,
      code: parsed.data.code,
      description: parsed.data.description,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update department. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "department.update",
    entityType: "department",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function setDepartmentActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("departments")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update department. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "department.reactivate" : "department.deactivate",
    entityType: "department",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}
