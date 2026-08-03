import "server-only";
import { redirect } from "next/navigation";

import type { OrganizationRole } from "@/enums";
import type { Session } from "@/types/auth";

import { getCurrentMembership } from "./get-current-membership";
import { isCurrentUserPlatformOwner } from "./get-current-platform-owner";
import { getCurrentUser } from "./get-current-user";

export async function requireAuthenticatedUser(): Promise<Session["user"]> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requirePlatformOwner(): Promise<Session["user"]> {
  const user = await requireAuthenticatedUser();
  const isOwner = await isCurrentUserPlatformOwner();

  if (!isOwner) {
    redirect("/unauthorized");
  }

  return user;
}

export async function requireOrganizationMembership(): Promise<Session> {
  const user = await requireAuthenticatedUser();
  const membership = await getCurrentMembership();

  if (!membership) {
    redirect("/unauthorized");
  }

  return { user, membership };
}

export async function requireRole(allowedRoles: OrganizationRole[]): Promise<Session> {
  const session = await requireOrganizationMembership();

  if (!allowedRoles.includes(session.membership.role)) {
    redirect("/unauthorized");
  }

  return session;
}

export async function requirePermission(
  check: (role: OrganizationRole) => boolean,
): Promise<Session> {
  const session = await requireOrganizationMembership();

  if (!check(session.membership.role)) {
    redirect("/unauthorized");
  }

  return session;
}
