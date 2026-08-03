"use server";

import { redirect } from "next/navigation";

import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentMembership } from "@/lib/auth/get-current-membership";
import { isCurrentUserPlatformOwner } from "@/lib/auth/get-current-platform-owner";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import { forgotPasswordSchema, loginSchema, resetPasswordSchema } from "@/utils/validations";

export async function login(input: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { success: false, message: "Invalid email or password." };
  }

  const { data: userData } = await supabase.auth.getUser();
  const membership = await getCurrentMembership();

  if (userData.user && membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      actorUserId: userData.user.id,
      action: "auth.login",
      entityType: "user",
      entityId: userData.user.id,
    });
    redirect("/dashboard");
  }

  if (await isCurrentUserPlatformOwner()) {
    redirect("/owner");
  }

  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const membership = userData.user ? await getCurrentMembership() : null;

  if (userData.user && membership) {
    await recordAuditLog({
      organizationId: membership.organizationId,
      actorUserId: userData.user.id,
      action: "auth.logout",
      entityType: "user",
      entityId: userData.user.id,
    });
  }

  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback`,
  });

  if (error) {
    console.error("Failed to send password reset email:", error.message);
  }

  return { success: true };
}

export async function resetPassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return {
      success: false,
      message: "Your reset link has expired. Please request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    return { success: false, message: "Could not reset your password. Please try again." };
  }

  redirect("/login?reset=success");
}
