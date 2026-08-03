import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";

import { logout } from "@/actions/auth";
import { EmptyState } from "@/components/shared/EmptyState";
import { requireAuthenticatedUser } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Unauthorized",
};

export default async function UnauthorizedPage() {
  await requireAuthenticatedUser();

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <EmptyState
        icon={ShieldAlert}
        title="You don't have access"
        description="Your account isn't a member of an organization, or doesn't have permission to view this page. Contact your administrator if you believe this is a mistake."
        action={
          <form action={logout}>
            <button
              type="submit"
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary"
            >
              Sign out
            </button>
          </form>
        }
      />
    </div>
  );
}
