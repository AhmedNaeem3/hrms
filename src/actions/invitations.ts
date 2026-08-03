"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { recordAuditLog } from "@/lib/audit/log";
import { requireAuthenticatedUser, requirePermission } from "@/lib/auth/guards";
import { sendInvitationEmail } from "@/lib/email/invitation-email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { InvitationRow, InvitationSummary } from "@/types/invitation";
import { canInviteWithRole, canManageEmployees } from "@/utils/permissions";
import { acceptInvitationSchema, inviteEmployeeSchema } from "@/utils/validations";

const INVITATION_TTL_DAYS = 7;
const RESEND_COOLDOWN_MS = 60_000;

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function invitationRedirectUrl(): string {
  return `${getAppUrl()}/auth/callback`;
}

export type PendingInvitationLookup =
  | { outcome: "valid"; invitation: InvitationRow; organizationName: string; employeeName: string }
  | { outcome: "expired" }
  | { outcome: "not_found" };

export async function getPendingInvitationForEmail(email: string): Promise<PendingInvitationLookup> {
  const admin = createSupabaseAdminClient();
  const normalizedEmail = email.trim().toLowerCase();

  const { data: invitation } = await admin
    .from("invitations")
    .select("*")
    .eq("email", normalizedEmail)
    .eq("status", "PENDING")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!invitation) {
    return { outcome: "not_found" };
  }

  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    await admin.from("invitations").update({ status: "EXPIRED" }).eq("id", invitation.id);
    return { outcome: "expired" };
  }

  const [{ data: organization }, { data: employee }] = await Promise.all([
    admin.from("organizations").select("name").eq("id", invitation.organization_id).maybeSingle(),
    admin
      .from("employees")
      .select("first_name, last_name")
      .eq("id", invitation.employee_id)
      .maybeSingle(),
  ]);

  return {
    outcome: "valid",
    invitation,
    organizationName: organization?.name ?? "your organization",
    employeeName: employee ? `${employee.first_name} ${employee.last_name}` : "there",
  };
}

export async function getLatestInvitationForEmployee(
  employeeId: string,
  organizationId: string,
): Promise<InvitationSummary | null> {
  const supabase = await createSupabaseServerClient();

  const { data } = await supabase
    .from("invitations")
    .select("id, status, intended_role, email, expires_at, created_at")
    .eq("employee_id", employeeId)
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    status: data.status,
    intendedRole: data.intended_role,
    email: data.email,
    expiresAt: data.expires_at,
    createdAt: data.created_at,
  };
}

async function createInvitationLink(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  email: string,
): Promise<{ url: string; error: null } | { url: null; error: { code?: string; message?: string } }> {
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { redirectTo: invitationRedirectUrl() },
  });

  if (error || !data) {
    return { url: null, error: error ?? { message: "Could not generate an invitation link." } };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url =
    `${supabaseUrl}/auth/v1/verify?token=${data.properties.hashed_token}` +
    `&type=invite&redirect_to=${encodeURIComponent(invitationRedirectUrl())}`;

  return { url, error: null };
}

function describeInviteSendError(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "email_address_invalid":
      return "This work email address looks invalid or unreachable. Please correct the employee's work email and try again.";
    case "email_exists":
      return "An account with this email already exists.";
    case "over_email_send_rate_limit":
      return "Too many invitation emails sent recently. Please wait a few minutes and try again.";
    default:
      return "Could not send the invitation email. Please try again.";
  }
}

export async function inviteEmployee(employeeId: string, input: unknown): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const parsed = inviteEmployeeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!canInviteWithRole(membership.role, parsed.data.intendedRole)) {
    return { success: false, message: "You do not have permission to invite an employee with that role." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: employee, error: employeeError } = await supabase
    .from("employees")
    .select("id, first_name, last_name, work_email, personal_email, user_id")
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId)
    .is("deleted_at", null)
    .single();

  if (employeeError || !employee) {
    return { success: false, message: "Employee not found." };
  }

  if (employee.user_id) {
    return { success: false, message: "This employee already has an active account." };
  }

  const targetEmail = parsed.data.emailTarget === "personal" ? employee.personal_email : employee.work_email;

  if (!targetEmail) {
    return {
      success: false,
      message: "This employee has no personal email on file. Add one or invite via work email instead.",
      fieldErrors: { emailTarget: ["No personal email on file for this employee."] },
    };
  }

  const { data: existingInvitation } = await supabase
    .from("invitations")
    .select("id")
    .eq("employee_id", employeeId)
    .eq("status", "PENDING")
    .maybeSingle();

  if (existingInvitation) {
    return {
      success: false,
      message: "An invitation is already pending for this employee. Use resend instead.",
    };
  }

  const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data: invitation, error: insertError } = await supabase
    .from("invitations")
    .insert({
      organization_id: membership.organizationId,
      employee_id: employeeId,
      email: targetEmail,
      intended_role: parsed.data.intendedRole,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (insertError || !invitation) {
    return { success: false, message: "Could not create invitation. Please try again." };
  }

  const admin = createSupabaseAdminClient();
  const linkResult = await createInvitationLink(admin, targetEmail);

  if (linkResult.error) {
    await supabase.from("invitations").delete().eq("id", invitation.id);
    return { success: false, message: describeInviteSendError(linkResult.error) };
  }

  const emailResult = await sendInvitationEmail({
    to: targetEmail,
    organizationName: membership.organizationName,
    actionUrl: linkResult.url,
  });

  if (!emailResult.success) {
    await supabase.from("invitations").delete().eq("id", invitation.id);
    return { success: false, message: "Could not send the invitation email. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "invitation.create",
    entityType: "invitation",
    entityId: invitation.id,
    afterValues: {
      employee_id: employeeId,
      email: targetEmail,
      email_target: parsed.data.emailTarget,
      intended_role: parsed.data.intendedRole,
    },
  });

  revalidatePath(`/people/${employeeId}`);

  return { success: true };
}

export async function resendInvitation(invitationId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const supabase = await createSupabaseServerClient();

  const { data: invitation, error: invitationError } = await supabase
    .from("invitations")
    .select("id, employee_id, email, status, updated_at")
    .eq("id", invitationId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (invitationError || !invitation) {
    return { success: false, message: "Invitation not found." };
  }

  if (invitation.status !== "PENDING" && invitation.status !== "EXPIRED") {
    return { success: false, message: "This invitation can no longer be resent." };
  }

  const msSinceLastUpdate = Date.now() - new Date(invitation.updated_at).getTime();
  if (msSinceLastUpdate < RESEND_COOLDOWN_MS) {
    return { success: false, message: "Please wait a moment before resending this invitation." };
  }

  const admin = createSupabaseAdminClient();
  const linkResult = await createInvitationLink(admin, invitation.email);

  if (linkResult.error) {
    return { success: false, message: describeInviteSendError(linkResult.error) };
  }

  const emailResult = await sendInvitationEmail({
    to: invitation.email,
    organizationName: membership.organizationName,
    actionUrl: linkResult.url,
  });

  if (!emailResult.success) {
    return { success: false, message: "Could not resend the invitation email. Please try again." };
  }

  const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { error: updateError } = await supabase
    .from("invitations")
    .update({ status: "PENDING", expires_at: expiresAt })
    .eq("id", invitationId)
    .eq("organization_id", membership.organizationId);

  if (updateError) {
    return { success: false, message: "Invitation email resent, but could not update its record." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "invitation.resend",
    entityType: "invitation",
    entityId: invitationId,
  });

  revalidatePath(`/people/${invitation.employee_id}`);

  return { success: true };
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  const { user, membership } = await requirePermission(canManageEmployees);

  const supabase = await createSupabaseServerClient();

  const { data: invitation, error: invitationError } = await supabase
    .from("invitations")
    .select("id, employee_id, status")
    .eq("id", invitationId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (invitationError || !invitation) {
    return { success: false, message: "Invitation not found." };
  }

  if (invitation.status !== "PENDING" && invitation.status !== "EXPIRED") {
    return { success: false, message: "This invitation can no longer be revoked." };
  }

  const { error: updateError } = await supabase
    .from("invitations")
    .update({ status: "REVOKED", revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("organization_id", membership.organizationId);

  if (updateError) {
    return { success: false, message: "Could not revoke invitation. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "invitation.revoke",
    entityType: "invitation",
    entityId: invitationId,
  });

  revalidatePath(`/people/${invitation.employee_id}`);

  return { success: true };
}

export async function acceptInvitation(input: unknown): Promise<ActionResult> {
  const user = await requireAuthenticatedUser();

  const parsed = acceptInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!user.email) {
    return { success: false, message: "Your account has no email on file. Please contact your administrator." };
  }

  const admin = createSupabaseAdminClient();
  const normalizedEmail = user.email.trim().toLowerCase();

  const { data: invitation, error: invitationError } = await admin
    .from("invitations")
    .select("*")
    .eq("email", normalizedEmail)
    .eq("status", "PENDING")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (invitationError || !invitation) {
    return { success: false, message: "This invitation is invalid or has already been used." };
  }

  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    await admin.from("invitations").update({ status: "EXPIRED" }).eq("id", invitation.id);
    return { success: false, message: "This invitation has expired. Please ask your administrator to resend it." };
  }

  const supabase = await createSupabaseServerClient();
  const { error: passwordError } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (passwordError) {
    return { success: false, message: "Could not set your password. Please try again." };
  }

  const { data: employee } = await admin
    .from("employees")
    .select("first_name, last_name")
    .eq("id", invitation.employee_id)
    .maybeSingle();

  await admin
    .from("user_profiles")
    .upsert({ id: user.id, display_name: employee ? `${employee.first_name} ${employee.last_name}` : user.email });

  const { error: membershipError } = await admin.from("organization_memberships").insert({
    organization_id: invitation.organization_id,
    user_id: user.id,
    role: invitation.intended_role,
    status: "ACTIVE",
  });

  if (membershipError && membershipError.code !== "23505") {
    return { success: false, message: "Could not connect your account to the organization. Please try again." };
  }

  const { error: employeeUpdateError } = await admin
    .from("employees")
    .update({ user_id: user.id, employment_status: "ONBOARDING" })
    .eq("id", invitation.employee_id)
    .eq("organization_id", invitation.organization_id);

  if (employeeUpdateError) {
    return { success: false, message: "Could not activate your employee record. Please try again." };
  }

  await admin
    .from("invitations")
    .update({ status: "ACCEPTED", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  await recordAuditLog({
    organizationId: invitation.organization_id,
    actorUserId: user.id,
    action: "invitation.accept",
    entityType: "invitation",
    entityId: invitation.id,
  });

  redirect("/dashboard");
}
