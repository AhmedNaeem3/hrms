import "server-only";

import { createSmtpTransport, getSmtpFromEmail } from "@/lib/email/smtp";
import {
  buildLeaveDecisionEmailHtml,
  buildLeaveRequestSubmittedEmailHtml,
  buildManagerReviewRequestEmailHtml,
} from "@/templates/email/leave";
import { getAppName } from "@/templates/email/shared";

export async function sendLeaveRequestSubmittedEmail(args: {
  to: string;
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  requestedDays: number;
  reason: string | null;
  actionUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `New leave request from ${args.employeeName}`,
      html: buildLeaveRequestSubmittedEmailHtml(args),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send leave request submitted email via SMTP:", error);
    return { success: false };
  }
}

export async function sendLeaveDecisionEmail(args: {
  to: string;
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  status: "APPROVED" | "REJECTED";
  comment: string | null;
  actionUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();
  const decisionLabel = args.status === "APPROVED" ? "approved" : "rejected";

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `Your leave request was ${decisionLabel}`,
      html: buildLeaveDecisionEmailHtml(args),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send leave decision email via SMTP:", error);
    return { success: false };
  }
}

export async function sendManagerReviewRequestEmail(args: {
  to: string;
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  actionUrl: string;
}): Promise<{ success: boolean }> {
  const transport = createSmtpTransport();
  const appName = getAppName();

  try {
    await transport.sendMail({
      from: `"${appName}" <${getSmtpFromEmail()}>`,
      to: args.to,
      subject: `${args.employeeName}'s leave request needs your review`,
      html: buildManagerReviewRequestEmailHtml(args),
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to send manager review request email via SMTP:", error);
    return { success: false };
  }
}
