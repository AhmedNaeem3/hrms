"use server";

import { revalidatePath } from "next/cache";

import { requirePlatformOwner } from "@/lib/auth/guards";
import { sendSetupInvitationEmail } from "@/lib/email/setup-invitation-email";
import { sendSignupRequestRejectedEmail } from "@/lib/email/signup-request-email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/types/actions";
import {
  OWNER_ORGANIZATIONS_PAGE_SIZE,
  type OrganizationOverviewRow,
  type SetupInvitationSummary,
  type SignupRequestSummary,
} from "@/types/owner";
import { createSetupInvitationSchema } from "@/utils/validations";

const DEFAULT_APP_URL = "http://localhost:3000";
const SIGNUP_REQUEST_INVITE_EXPIRY_DAYS = 7;

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? DEFAULT_APP_URL;
}

export async function getOrganizationsOverview(
  page = 1,
): Promise<
  ActionResult<{
    items: OrganizationOverviewRow[];
    totalCount: number;
    totalEmployees: number;
    totalAdmins: number;
  }>
> {
  await requirePlatformOwner();

  const admin = createSupabaseAdminClient();
  const offset = (Math.max(1, page) - 1) * OWNER_ORGANIZATIONS_PAGE_SIZE;

  const { data, error } = await admin.rpc("fn_owner_organizations_overview", {
    p_limit: OWNER_ORGANIZATIONS_PAGE_SIZE,
    p_offset: offset,
  });

  if (error) {
    return { success: false, message: "Could not load organizations." };
  }

  const rows = data ?? [];

  return {
    success: true,
    data: {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        createdAt: row.created_at,
        employeeCount: Number(row.employee_count),
        adminCount: Number(row.admin_count),
      })),
      totalCount: rows.length > 0 ? Number(rows[0].total_count) : 0,
      totalEmployees: rows.length > 0 ? Number(rows[0].total_employees) : 0,
      totalAdmins: rows.length > 0 ? Number(rows[0].total_admins) : 0,
    },
  };
}

export async function listSetupInvitations(): Promise<
  ActionResult<{ items: SetupInvitationSummary[]; totalCount: number }>
> {
  await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const [{ data, error }, { count }] = await Promise.all([
    admin
      .from("setup_invitations")
      .select("id, token, organization_name_hint, email_hint, status, expires_at, used_at, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    admin.from("setup_invitations").select("id", { count: "exact", head: true }),
  ]);

  if (error) {
    return { success: false, message: "Could not load setup invitations." };
  }

  return {
    success: true,
    data: {
      items: (data ?? []).map((invite) => ({
        id: invite.id,
        token: invite.token,
        organizationNameHint: invite.organization_name_hint,
        emailHint: invite.email_hint,
        status: invite.status,
        expiresAt: invite.expires_at,
        usedAt: invite.used_at,
        createdAt: invite.created_at,
        link: `${getAppUrl()}/setup?token=${invite.token}`,
      })),
      totalCount: count ?? 0,
    },
  };
}

export async function createSetupInvitationFromDashboard(
  input: unknown,
): Promise<ActionResult<{ link: string; emailSent: boolean }>> {
  await requirePlatformOwner();

  const parsed = createSetupInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();

  const expiresAt = new Date(Date.now() + parsed.data.expiryDays * 24 * 60 * 60 * 1000).toISOString();

  const { data: invite, error } = await admin
    .from("setup_invitations")
    .insert({
      organization_name_hint: parsed.data.organizationNameHint,
      email_hint: parsed.data.emailHint,
      expires_at: expiresAt,
    })
    .select("token")
    .single();

  if (error || !invite) {
    return { success: false, message: "Could not create the setup invitation. Please try again." };
  }

  const link = `${getAppUrl()}/setup?token=${invite.token}`;

  let emailSent = false;
  if (parsed.data.emailHint) {
    const emailResult = await sendSetupInvitationEmail({
      to: parsed.data.emailHint,
      organizationNameHint: parsed.data.organizationNameHint,
      actionUrl: link,
    });
    emailSent = emailResult.success;
  }

  revalidatePath("/owner");

  return { success: true, data: { link, emailSent } };
}

export async function revokeSetupInvitation(invitationId: string): Promise<ActionResult> {
  await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("setup_invitations")
    .update({ status: "REVOKED" })
    .eq("id", invitationId)
    .eq("status", "PENDING");

  if (error) {
    return { success: false, message: "Could not revoke the invitation. Please try again." };
  }

  revalidatePath("/owner");

  return { success: true };
}

export async function getPendingSignupRequestCount(): Promise<ActionResult<number>> {
  await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const { count, error } = await admin
    .from("signup_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "PENDING");

  if (error) {
    return { success: false, message: "Could not load signup request count." };
  }

  return { success: true, data: count ?? 0 };
}

export async function listSignupRequests(): Promise<ActionResult<SignupRequestSummary[]>> {
  await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("signup_requests")
    .select("id, organization_name, requester_first_name, requester_last_name, requester_email, status, created_at")
    .eq("status", "PENDING")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return { success: false, message: "Could not load signup requests." };
  }

  return {
    success: true,
    data: (data ?? []).map((request) => ({
      id: request.id,
      organizationName: request.organization_name,
      requesterFirstName: request.requester_first_name,
      requesterLastName: request.requester_last_name,
      requesterEmail: request.requester_email,
      status: request.status,
      createdAt: request.created_at,
    })),
  };
}

export async function approveSignupRequest(requestId: string): Promise<ActionResult> {
  const owner = await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const { data: request, error: requestError } = await admin
    .from("signup_requests")
    .select("id, organization_name, requester_email, status")
    .eq("id", requestId)
    .single();

  if (requestError || !request) {
    return { success: false, message: "Signup request not found." };
  }

  if (request.status !== "PENDING") {
    return { success: false, message: "This request has already been reviewed." };
  }

  const expiresAt = new Date(
    Date.now() + SIGNUP_REQUEST_INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const { data: invite, error: inviteError } = await admin
    .from("setup_invitations")
    .insert({
      organization_name_hint: request.organization_name,
      email_hint: request.requester_email,
      expires_at: expiresAt,
    })
    .select("id, token")
    .single();

  if (inviteError || !invite) {
    return { success: false, message: "Could not create the setup invitation. Please try again." };
  }

  const { error: updateError } = await admin
    .from("signup_requests")
    .update({
      status: "APPROVED",
      reviewed_at: new Date().toISOString(),
      reviewed_by: owner.id,
      resulting_setup_invitation_id: invite.id,
    })
    .eq("id", requestId)
    .eq("status", "PENDING");

  if (updateError) {
    return { success: false, message: "Could not update the signup request. Please try again." };
  }

  await sendSetupInvitationEmail({
    to: request.requester_email,
    organizationNameHint: request.organization_name,
    actionUrl: `${getAppUrl()}/setup?token=${invite.token}`,
  });

  revalidatePath("/owner");

  return { success: true };
}

export async function rejectSignupRequest(requestId: string): Promise<ActionResult> {
  const owner = await requirePlatformOwner();

  const admin = createSupabaseAdminClient();

  const { data: request, error: requestError } = await admin
    .from("signup_requests")
    .select("id, organization_name, requester_email, status")
    .eq("id", requestId)
    .single();

  if (requestError || !request) {
    return { success: false, message: "Signup request not found." };
  }

  if (request.status !== "PENDING") {
    return { success: false, message: "This request has already been reviewed." };
  }

  const { error: updateError } = await admin
    .from("signup_requests")
    .update({
      status: "REJECTED",
      reviewed_at: new Date().toISOString(),
      reviewed_by: owner.id,
    })
    .eq("id", requestId)
    .eq("status", "PENDING");

  if (updateError) {
    return { success: false, message: "Could not update the signup request. Please try again." };
  }

  await sendSignupRequestRejectedEmail({
    to: request.requester_email,
    organizationName: request.organization_name,
  });

  revalidatePath("/owner");

  return { success: true };
}
