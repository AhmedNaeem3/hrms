import { escapeHtml, getAppName } from "@/templates/email/shared";

export function buildSignupRequestReceivedEmailHtml(args: {
  organizationName: string;
  requesterName: string;
  requesterEmail: string;
  dashboardUrl: string;
}): string {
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
                <h1 style="margin:0 0 16px; font-size:21px; font-weight:600; line-height:1.35; color:#1A1A1A;">
                  New workspace signup request
                </h1>
                <p style="margin:0 0 28px; font-size:14px; line-height:1.65; color:#3d4f5b;">
                  <strong>${escapeHtml(args.requesterName)}</strong> (${escapeHtml(args.requesterEmail)}) has requested a
                  workspace for <strong>${escapeHtml(args.organizationName)}</strong>. Review it in the owner dashboard
                  to approve or reject.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:6px; background-color:#73C41D;">
                      <a
                        href="${args.dashboardUrl}"
                        style="display:inline-block; padding:12px 28px; font-size:14px; font-weight:600; color:#0F2A1D; text-decoration:none; border-radius:6px;"
                      >
                        Review request
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px; border-top:1px solid #e1e5e8;">
                <p style="margin:0; font-size:12px; line-height:1.6; color:#a8b3bc;">
                  You're receiving this because you're a platform owner on ${appName}.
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

export function buildSignupRequestRejectedEmailHtml(organizationName: string): string {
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
                <h1 style="margin:0 0 16px; font-size:21px; font-weight:600; line-height:1.35; color:#1A1A1A;">
                  Update on your workspace request
                </h1>
                <p style="margin:0 0 8px; font-size:14px; line-height:1.65; color:#3d4f5b;">
                  Thanks for your interest in ${appName}. We weren't able to approve the workspace request for
                  <strong>${escapeHtml(organizationName)}</strong> at this time.
                </p>
                <p style="margin:0; font-size:14px; line-height:1.65; color:#3d4f5b;">
                  If you have questions, please reach out to whoever shared ${appName} with you.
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
