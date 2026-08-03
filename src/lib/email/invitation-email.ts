import "server-only";

import { createSmtpTransport, getSmtpFromEmail } from "@/lib/email/smtp";
import { buildInvitationEmailHtml } from "@/templates/email/invitation";
import { getAppName } from "@/templates/email/shared";

export async function sendInvitationEmail(args: {
  to: string;
  organizationName: string;
  actionUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `You've been invited to join ${args.organizationName}`,
      html: buildInvitationEmailHtml(args.organizationName, args.actionUrl),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send invitation email via SMTP:", error);
    return { success: false };
  }
}
