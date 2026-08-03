"use server";

import { revalidatePath } from "next/cache";

import { recordAuditLog } from "@/lib/audit/log";
import { requirePermission } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { canAccessSettings } from "@/utils/permissions";
import { locationSchema } from "@/utils/validations";

const SETTINGS_PATH = "/settings/locations";

export async function createLocation(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = locationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("locations")
    .insert({
      organization_id: membership.organizationId,
      name: parsed.data.name,
      address: parsed.data.address,
      city: parsed.data.city,
      country_code: parsed.data.countryCode,
      timezone: parsed.data.timezone,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { success: false, message: "Could not create location. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "location.create",
    entityType: "location",
    entityId: data.id,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function updateLocation(id: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = locationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("locations")
    .select("name, address, city, country_code, timezone")
    .eq("id", id)
    .eq("organization_id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Location not found." };
  }

  const { error } = await supabase
    .from("locations")
    .update({
      name: parsed.data.name,
      address: parsed.data.address,
      city: parsed.data.city,
      country_code: parsed.data.countryCode,
      timezone: parsed.data.timezone,
    })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update location. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "location.update",
    entityType: "location",
    entityId: id,
    beforeValues: before,
    afterValues: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}

export async function setLocationActive(id: string, isActive: boolean): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("locations")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("organization_id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update location. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: isActive ? "location.reactivate" : "location.deactivate",
    entityType: "location",
    entityId: id,
    afterValues: { is_active: isActive },
  });

  revalidatePath(SETTINGS_PATH);

  return { success: true };
}
