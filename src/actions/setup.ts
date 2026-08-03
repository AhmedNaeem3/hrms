"use server";

import { redirect } from "next/navigation";

import { SETUP_ADMIN_TITLE_OTHER } from "@/constants";
import { recordAuditLog } from "@/lib/audit/log";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { setupOrganizationSchema } from "@/utils/validations";

const BOOTSTRAP_EMPLOYEE_NUMBER = "EMP-0001";

export type SetupInvitationLookup =
  | { outcome: "valid"; organizationNameHint: string | null; emailHint: string | null }
  | { outcome: "missing" }
  | { outcome: "not_found" }
  | { outcome: "expired" }
  | { outcome: "used" }
  | { outcome: "revoked" };

async function lookupPendingInvitation(admin: ReturnType<typeof createSupabaseAdminClient>, token: string) {
  const { data: invitation } = await admin.from("setup_invitations").select("*").eq("token", token).maybeSingle();

  if (!invitation) {
    return null;
  }

  if (invitation.status === "PENDING" && new Date(invitation.expires_at).getTime() < Date.now()) {
    await admin.from("setup_invitations").update({ status: "EXPIRED" }).eq("id", invitation.id);
    return { ...invitation, status: "EXPIRED" as const };
  }

  return invitation;
}

export async function validateSetupInvitation(token: string | undefined): Promise<SetupInvitationLookup> {
  if (!token) {
    return { outcome: "missing" };
  }

  const admin = createSupabaseAdminClient();
  const invitation = await lookupPendingInvitation(admin, token);

  if (!invitation) {
    return { outcome: "not_found" };
  }

  switch (invitation.status) {
    case "PENDING":
      return {
        outcome: "valid",
        organizationNameHint: invitation.organization_name_hint,
        emailHint: invitation.email_hint,
      };
    case "USED":
      return { outcome: "used" };
    case "EXPIRED":
      return { outcome: "expired" };
    case "REVOKED":
      return { outcome: "revoked" };
  }
}

export async function bootstrapOrganization(token: string, input: unknown): Promise<ActionResult> {
  const parsed = setupOrganizationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();

  const invitation = await lookupPendingInvitation(admin, token);
  if (!invitation || invitation.status !== "PENDING") {
    return {
      success: false,
      message: "This setup link is no longer valid. Please ask the platform owner for a new invite.",
    };
  }

  const jobTitleName =
    parsed.data.adminTitlePreset === SETUP_ADMIN_TITLE_OTHER
      ? (parsed.data.adminTitleCustom ?? "")
      : parsed.data.adminTitlePreset;

  const { data: userResult, error: userError } = await admin.auth.admin.createUser({
    email: parsed.data.adminEmail,
    password: parsed.data.adminPassword,
    email_confirm: true,
  });

  if (userError || !userResult.user) {
    if (userError?.code === "email_exists") {
      return {
        success: false,
        message: "An account with this email already exists.",
        fieldErrors: { adminEmail: ["An account with this email already exists."] },
      };
    }
    return { success: false, message: "Could not create the admin account. Please try again." };
  }

  const adminUserId = userResult.user.id;

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: parsed.data.organizationName, slug: parsed.data.organizationSlug })
    .select("id")
    .single();

  if (orgError || !org) {
    await admin.auth.admin.deleteUser(adminUserId);
    if (orgError?.code === "23505") {
      return {
        success: false,
        message: "That workspace URL is already taken.",
        fieldErrors: { organizationSlug: ["That workspace URL is already taken."] },
      };
    }
    return { success: false, message: "Could not create the organization. Please try again." };
  }

  const organizationId = org.id;

  const rollback = async () => {

    await admin.from("organizations").delete().eq("id", organizationId);
    await admin.auth.admin.deleteUser(adminUserId);
  };

  const { error: profileError } = await admin
    .from("user_profiles")
    .upsert({ id: adminUserId, display_name: `${parsed.data.adminFirstName} ${parsed.data.adminLastName}` });

  if (profileError) {
    await rollback();
    return { success: false, message: "Could not set up the admin account. Please try again." };
  }

  const { error: membershipError } = await admin.from("organization_memberships").insert({
    organization_id: organizationId,
    user_id: adminUserId,
    role: "ADMIN",
    status: "ACTIVE",
  });

  if (membershipError) {
    await rollback();
    return { success: false, message: "Could not set up the admin account. Please try again." };
  }

  const { data: jobTitle, error: jobTitleError } = await admin
    .from("job_titles")
    .insert({ organization_id: organizationId, name: jobTitleName })
    .select("id")
    .single();

  if (jobTitleError || !jobTitle) {
    await rollback();
    return { success: false, message: "Could not set up the admin profile. Please try again." };
  }

  const { error: employeeError } = await admin.from("employees").insert({
    organization_id: organizationId,
    user_id: adminUserId,
    employee_number: BOOTSTRAP_EMPLOYEE_NUMBER,
    first_name: parsed.data.adminFirstName,
    last_name: parsed.data.adminLastName,
    work_email: parsed.data.adminEmail,
    job_title_id: jobTitle.id,
    employment_type: "FULL_TIME",
    employment_status: "ACTIVE",
    join_date: new Date().toISOString().slice(0, 10),
  });

  if (employeeError) {
    await rollback();
    return { success: false, message: "Could not set up the admin profile. Please try again." };
  }

  await admin
    .from("setup_invitations")
    .update({ status: "USED", used_at: new Date().toISOString(), used_by_organization_id: organizationId })
    .eq("id", invitation.id)
    .eq("status", "PENDING");

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: parsed.data.adminEmail,
    password: parsed.data.adminPassword,
  });

  if (signInError) {
    return { success: false, message: "Workspace created. Please sign in with your new password." };
  }

  await recordAuditLog({
    organizationId,
    actorUserId: adminUserId,
    action: "organization.bootstrap",
    entityType: "organization",
    entityId: organizationId,
    afterValues: { name: parsed.data.organizationName, slug: parsed.data.organizationSlug },
  });

  redirect("/getting-started");
}
