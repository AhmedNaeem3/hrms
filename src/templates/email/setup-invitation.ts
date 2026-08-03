import { escapeHtml, getAppName } from "@/templates/email/shared";

export function buildSetupInvitationEmailHtml(organizationNameHint: string | null, actionUrl: string): string {
  const appName = escapeHtml(getAppName());
  const intro = organizationNameHint
    ? `You've been invited to set up <strong>${escapeHtml(organizationNameHint)}</strong> on ${appName}.`
    : `You've been invited to set up a new organization on ${appName}.`;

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
                  Set up your workspace
                </h1>
                <p style="margin:0 0 28px; font-size:14px; line-height:1.65; color:#3d4f5b;">
                  ${intro} Follow the button below to create your organization and become its first administrator.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="border-radius:6px; background-color:#73C41D;">
                      <a
                        href="${actionUrl}"
                        style="display:inline-block; padding:12px 28px; font-size:14px; font-weight:600; color:#0F2A1D; text-decoration:none; border-radius:6px;"
                      >
                        Create your workspace
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:28px 0 0; font-size:12px; line-height:1.6; color:#7c8c9a;">
                  This link can only be used once and will expire. If the button above doesn't work, copy
                  and paste this URL into your browser:
                  <br />
                  <a href="${actionUrl}" style="color:#1E5138; word-break:break-all;">${actionUrl}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px; border-top:1px solid #e1e5e8;">
                <p style="margin:0; font-size:12px; line-height:1.6; color:#a8b3bc;">
                  If you weren't expecting this invitation, you can safely ignore this email.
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
