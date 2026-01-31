/**
 * Email Templates
 *
 * HTML templates for transactional emails.
 */

const APP_URL = process.env.APP_URL || 'http://localhost:3000';

/**
 * Base email wrapper with consistent styling
 */
function wrapTemplate(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kameleon Platform</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);">
          <!-- Header -->
          <tr>
            <td style="padding: 30px 40px; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">
                🦎 Kameleon Platform
              </h1>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 20px 40px; background-color: #f9fafb; border-top: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
              <p style="margin: 0; color: #6b7280; font-size: 12px; text-align: center;">
                © ${new Date().getFullYear()} Kameleon Platform. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Invitation email template
 */
export function invitationEmailTemplate(data: {
  userName: string;
  tenantName: string;
  tenantSlug: string;
  inviterName: string;
  invitationToken: string;
}): { subject: string; html: string; text: string } {
  const acceptUrl = `${APP_URL}/accept-invitation?token=${data.invitationToken}`;

  const html = wrapTemplate(`
    <h2 style="margin: 0 0 20px; color: #111827; font-size: 20px;">
      You've been invited to join ${data.tenantName}
    </h2>
    <p style="margin: 0 0 16px; color: #374151; font-size: 16px; line-height: 1.5;">
      Hi ${data.userName},
    </p>
    <p style="margin: 0 0 16px; color: #374151; font-size: 16px; line-height: 1.5;">
      <strong>${data.inviterName}</strong> has invited you to join <strong>${data.tenantName}</strong> on Kameleon Platform.
    </p>
    <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.5;">
      Click the button below to accept the invitation and set up your account:
    </p>
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td>
          <a href="${acceptUrl}" style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
            Accept Invitation
          </a>
        </td>
      </tr>
    </table>
    <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px; line-height: 1.5;">
      If you didn't expect this invitation, you can safely ignore this email.
    </p>
    <p style="margin: 16px 0 0; color: #9ca3af; font-size: 12px;">
      Or copy this link: <a href="${acceptUrl}" style="color: #6366f1;">${acceptUrl}</a>
    </p>
  `);

  const text = `
You've been invited to join ${data.tenantName}

Hi ${data.userName},

${data.inviterName} has invited you to join ${data.tenantName} on Kameleon Platform.

Accept the invitation here: ${acceptUrl}

If you didn't expect this invitation, you can safely ignore this email.
  `.trim();

  return {
    subject: `You've been invited to join ${data.tenantName}`,
    html,
    text,
  };
}

export const emailTemplates = {
  invitation: invitationEmailTemplate,
};
