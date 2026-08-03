"use server";

import { revalidatePath } from "next/cache";

import { ACCEPTED_LOGO_MIME_TYPES, MAX_LOGO_FILE_BYTES } from "@/constants";
import { recordAuditLog } from "@/lib/audit/log";
import { requirePermission } from "@/lib/auth/guards";
import { STORAGE_BUCKET } from "@/lib/storage/bucket";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { GettingStartedStatus } from "@/types/getting-started";
import { canAccessSettings } from "@/utils/permissions";
import { companySettingsSchema } from "@/utils/validations";

function sanitizeFilename(filename: string): string {
  return filename.trim().toLowerCase().replace(/[^a-z0-9.]+/g, "-");
}

export async function updateCompanySettings(input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const parsed = companySettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();

  const { data: before, error: beforeError } = await supabase
    .from("organizations")
    .select("name, email, phone, website, country_code, timezone, working_days, default_start_time, default_end_time")
    .eq("id", membership.organizationId)
    .single();

  if (beforeError || !before) {
    return { success: false, message: "Could not load current settings. Please try again." };
  }

  const { error } = await supabase
    .from("organizations")
    .update({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      website: parsed.data.website,
      country_code: parsed.data.countryCode,
      timezone: parsed.data.timezone,
      working_days: parsed.data.workingDays,
      default_start_time: parsed.data.defaultStartTime,
      default_end_time: parsed.data.defaultEndTime,
    })
    .eq("id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not save company settings. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "organization.update",
    entityType: "organization",
    entityId: membership.organizationId,
    beforeValues: before,
    afterValues: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      website: parsed.data.website,
      country_code: parsed.data.countryCode,
      timezone: parsed.data.timezone,
      working_days: parsed.data.workingDays,
      default_start_time: parsed.data.defaultStartTime,
      default_end_time: parsed.data.defaultEndTime,
    },
  });

  revalidatePath("/settings/company");

  return { success: true };
}

export async function uploadCompanyLogo(formData: FormData): Promise<ActionResult<{ logoPath: string }>> {
  const { user, membership } = await requirePermission(canAccessSettings);

  const file = formData.get("logo");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "No file was provided." };
  }

  if (!ACCEPTED_LOGO_MIME_TYPES.includes(file.type as (typeof ACCEPTED_LOGO_MIME_TYPES)[number])) {
    return { success: false, message: "Unsupported file type. Use PNG, JPEG, WebP, or SVG." };
  }

  if (file.size > MAX_LOGO_FILE_BYTES) {
    return { success: false, message: "File is too large. Max size is 2MB." };
  }

  const supabase = await createSupabaseServerClient();
  const path = `organizations/${membership.organizationId}/logo/${Date.now()}-${sanitizeFilename(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { success: false, message: "Could not upload logo. Please try again." };
  }

  const { data: before } = await supabase
    .from("organizations")
    .select("logo_path")
    .eq("id", membership.organizationId)
    .single();

  const { error: updateError } = await supabase
    .from("organizations")
    .update({ logo_path: path })
    .eq("id", membership.organizationId);

  if (updateError) {
    return { success: false, message: "Logo uploaded, but could not save it. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "organization.update_logo",
    entityType: "organization",
    entityId: membership.organizationId,
    beforeValues: { logo_path: before?.logo_path ?? null },
    afterValues: { logo_path: path },
  });

  revalidatePath("/settings/company");

  return { success: true, data: { logoPath: path } };
}


export async function getGettingStartedStatus(
  organizationId: string,
  options: { lightweight?: boolean } = {},
): Promise<GettingStartedStatus> {
  const supabase = await createSupabaseServerClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("logo_path, phone, website, getting_started_dismissed_at")
    .eq("id", organizationId)
    .single();

  const isDismissed = org?.getting_started_dismissed_at != null;

  if (isDismissed && options.lightweight) {
    return { steps: [], completedCount: 0, totalCount: 0, isComplete: true, isDismissed: true };
  }

  const [
    { count: departmentCount },
    { count: locationCount },
    { count: jobTitleCount },
    { count: leaveTypeCount },
    { count: employeeCount },
  ] = await Promise.all([
    supabase.from("departments").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("locations").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("job_titles").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("leave_types").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("is_active", true),
    supabase.from("employees").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).is("deleted_at", null),
  ]);

  const steps: GettingStartedStatus["steps"] = [
    {
      key: "company_profile",
      label: "Company profile",
      description: "Add your logo, phone number, and website.",
      href: "/settings/company",
      complete: Boolean(org?.logo_path || org?.phone || org?.website),
    },
    {
      key: "departments",
      label: "Departments",
      description: "Set up how your teams are organized.",
      href: "/settings/departments",
      complete: (departmentCount ?? 0) > 0,
    },
    {
      key: "locations",
      label: "Locations",
      description: "Add the places your people work from.",
      href: "/settings/locations",
      complete: (locationCount ?? 0) > 0,
    },
    {
      key: "job_titles",
      label: "Job titles",
      description: "Define the roles your employees can hold.",
      href: "/settings/job-titles",
      complete: (jobTitleCount ?? 0) > 0,
    },
    {
      key: "leave_types",
      label: "Leave types",
      description: "Configure the kinds of leave your organization offers.",
      href: "/settings/leave",
      complete: (leaveTypeCount ?? 0) > 0,
    },
    {
      key: "invite_team",
      label: "Invite your team",
      description: "Bring your employees into the workspace.",
      href: "/people",
      complete: (employeeCount ?? 0) > 1,
    },
  ];

  const completedCount = steps.filter((step) => step.complete).length;

  return {
    steps,
    completedCount,
    totalCount: steps.length,
    isComplete: completedCount === steps.length,
    isDismissed,
  };
}

export async function dismissGettingStartedAction(): Promise<ActionResult> {
  const { membership } = await requirePermission(canAccessSettings);

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("organizations")
    .update({ getting_started_dismissed_at: new Date().toISOString() })
    .eq("id", membership.organizationId);

  if (error) {
    return { success: false, message: "Could not update. Please try again." };
  }

  revalidatePath("/", "layout");

  return { success: true };
}
