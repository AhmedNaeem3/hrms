import "server-only";

import { createSmtpTransport, getSmtpFromEmail } from "@/lib/email/smtp";
import { buildSetupInvitationEmailHtml } from "@/templates/email/setup-invitation";
import { getAppName } from "@/templates/email/shared";

export async function sendSetupInvitationEmail(args: {
  to: string;
  organizationNameHint: string | null;
  actionUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `Set up your workspace on ${appName}`,
      html: buildSetupInvitationEmailHtml(args.organizationNameHint, args.actionUrl),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send setup invitation email via SMTP:", error);
    return { success: false };
  }
}
