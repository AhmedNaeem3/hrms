import "server-only";

import { createSmtpTransport, getSmtpFromEmail } from "@/lib/email/smtp";
import { getAppName } from "@/templates/email/shared";
import {
  buildSignupRequestReceivedEmailHtml,
  buildSignupRequestRejectedEmailHtml,
} from "@/templates/email/signup-request";

export async function sendSignupRequestReceivedEmail(args: {
  to: string;
  organizationName: string;
  requesterName: string;
  requesterEmail: string;
  dashboardUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `New workspace signup request: ${args.organizationName}`,
      html: buildSignupRequestReceivedEmailHtml(args),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send signup request received email via SMTP:", error);
    return { success: false };
  }
}

export async function sendSignupRequestRejectedEmail(args: {
  to: string;
  organizationName: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `Update on your ${appName} workspace request`,
      html: buildSignupRequestRejectedEmailHtml(args.organizationName),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send signup request rejected email via SMTP:", error);
    return { success: false };
  }
}
