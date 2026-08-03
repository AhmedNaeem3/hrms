"use server";

import { sendSignupRequestReceivedEmail } from "@/lib/email/signup-request-email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/types/actions";
import { signupRequestSchema } from "@/utils/validations";

const DEFAULT_APP_URL = "http://localhost:3000";
const REQUEST_COOLDOWN_HOURS = 24;

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? DEFAULT_APP_URL;
}

export async function submitSignupRequest(input: unknown): Promise<ActionResult> {
  const parsed = signupRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();

  const cooldownSince = new Date(Date.now() - REQUEST_COOLDOWN_HOURS * 60 * 60 * 1000).toISOString();
  const { data: recent } = await admin
    .from("signup_requests")
    .select("status")
    .eq("requester_email", parsed.data.requesterEmail)
    .gte("created_at", cooldownSince)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (recent?.status === "PENDING") {
    return {
      success: false,
      message: "We already have a pending request for this email address. We'll be in touch soon.",
    };
  }
  if (recent) {
    return {
      success: false,
      message: "You've already submitted a request recently. Please wait before submitting another.",
    };
  }

  const { error } = await admin.from("signup_requests").insert({
    organization_name: parsed.data.organizationName,
    requester_first_name: parsed.data.requesterFirstName,
    requester_last_name: parsed.data.requesterLastName,
    requester_email: parsed.data.requesterEmail,
  });

  if (error) {
    return { success: false, message: "Could not submit your request. Please try again." };
  }

  const { data: owners } = await admin.from("platform_owners").select("email");
  const dashboardUrl = `${getAppUrl()}/owner`;

  await Promise.all(
    (owners ?? []).map((owner) =>
      sendSignupRequestReceivedEmail({
        to: owner.email,
        organizationName: parsed.data.organizationName,
        requesterName: `${parsed.data.requesterFirstName} ${parsed.data.requesterLastName}`,
        requesterEmail: parsed.data.requesterEmail,
        dashboardUrl,
      }),
    ),
  );

  return { success: true };
}
