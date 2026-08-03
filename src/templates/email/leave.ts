import { escapeHtml, getAppName } from "@/templates/email/shared";

function buildEmailShell(args: { title: string; bodyHtml: string }): string {
  const appName = escapeHtml(getAppName());

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${appName}</title>
  </head>
  <body style="margin:0; padding:0; background-color:#F7F7F5; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F7F7F5; padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px; width:100%; background-color:#ffffff; border:1px solid #e1e5e8; border-radius:12px; overflow:hidden;">
            <tr>
              <td style="background-color:#0F2A1D; padding:24px 32px;">
                <span style="font-size:15px; font-weight:600; letter-spacing:0.02em; color:#73C41D;">${appName}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 8px;">
                ${args.bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px; border-top:1px solid #e1e5e8;">
                <p style="margin:0; font-size:12px; line-height:1.6; color:#a8b3bc;">
                  This is an automated notification from ${appName}.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildActionButtonHtml(actionUrl: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0">
  <tr>
    <td style="border-radius:6px; background-color:#73C41D;">
      <a
        href="${actionUrl}"
        style="display:inline-block; padding:12px 28px; font-size:14px; font-weight:600; color:#0F2A1D; text-decoration:none; border-radius:6px;"
      >
        ${label}
      </a>
    </td>
  </tr>
</table>
<p style="margin:28px 0 0; font-size:12px; line-height:1.6; color:#7c8c9a;">
  If the button above doesn't work, copy and paste this URL into your browser:
  <br />
  <a href="${actionUrl}" style="color:#1E5138; word-break:break-all;">${actionUrl}</a>
</p>`;
}

function formatDateRange(startDate: string, endDate: string): string {
  return startDate === endDate ? startDate : `${startDate} – ${endDate}`;
}

export function buildLeaveRequestSubmittedEmailHtml(args: {
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  requestedDays: number;
  reason: string | null;
  actionUrl: string;
}): string {
  const employeeName = escapeHtml(args.employeeName);
  const leaveTypeName = escapeHtml(args.leaveTypeName);
  const dayLabel = args.requestedDays === 1 ? "day" : "days";

  const bodyHtml = `<h1 style="margin:0 0 16px; font-size:21px; font-weight:600; line-height:1.35; color:#1A1A1A;">
  New leave request from ${employeeName}
</h1>
<p style="margin:0 0 20px; font-size:14px; line-height:1.65; color:#3d4f5b;">
  ${employeeName} has requested ${args.requestedDays} ${dayLabel} of ${leaveTypeName}
  (${formatDateRange(args.startDate, args.endDate)}).
  ${args.reason ? `Reason: ${escapeHtml(args.reason)}` : ""}
</p>
${buildActionButtonHtml(args.actionUrl, "View request")}`;

  return buildEmailShell({ title: "New leave request", bodyHtml });
}

export function buildLeaveDecisionEmailHtml(args: {
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  status: "APPROVED" | "REJECTED";
  comment: string | null;
  actionUrl: string;
}): string {
  const leaveTypeName = escapeHtml(args.leaveTypeName);
  const decisionLabel = args.status === "APPROVED" ? "approved" : "rejected";

  const bodyHtml = `<h1 style="margin:0 0 16px; font-size:21px; font-weight:600; line-height:1.35; color:#1A1A1A;">
  Your leave request was ${decisionLabel}
</h1>
<p style="margin:0 0 20px; font-size:14px; line-height:1.65; color:#3d4f5b;">
  Your request for ${leaveTypeName} (${formatDateRange(args.startDate, args.endDate)}) has been ${decisionLabel}.
  ${args.comment ? `Comment: ${escapeHtml(args.comment)}` : ""}
</p>
${buildActionButtonHtml(args.actionUrl, "View request")}`;

  return buildEmailShell({ title: "Leave request decision", bodyHtml });
}

export function buildManagerReviewRequestEmailHtml(args: {
  employeeName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  actionUrl: string;
}): string {
  const employeeName = escapeHtml(args.employeeName);
  const leaveTypeName = escapeHtml(args.leaveTypeName);

  const bodyHtml = `<h1 style="margin:0 0 16px; font-size:21px; font-weight:600; line-height:1.35; color:#1A1A1A;">
  ${employeeName}'s leave request needs your review
</h1>
<p style="margin:0 0 20px; font-size:14px; line-height:1.65; color:#3d4f5b;">
  HR is asking you to review ${employeeName}'s request for ${leaveTypeName}
  (${formatDateRange(args.startDate, args.endDate)}).
</p>
${buildActionButtonHtml(args.actionUrl, "Review request")}`;

  return buildEmailShell({ title: "Leave request review requested", bodyHtml });
}
