import { Resend } from "resend";
import { APP_CONFIG } from "./config";

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

const FROM_EMAIL = process.env.EMAIL_FROM || `${APP_CONFIG.name} <crew@vibeevents.example>`;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmailShell({
  badge,
  headline,
  preheader,
  bodyHtml,
  ctaLabel,
  ctaUrl,
}: {
  badge: string;
  headline: string;
  preheader: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0B0B0B;color:#F5F4F0;font-family:Inter,system-ui,-apple-system,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0B0B0B;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:580px;background:#141414;border:1px solid #2A2A2A;border-radius:2px;">
          <tr>
            <td style="padding:28px 32px 22px;border-bottom:1px solid #2A2A2A;">
              <div style="font-family:monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#A8A8A8;">${escapeHtml(APP_CONFIG.name)} / CREW OPERATIONS</div>
              <div style="margin-top:14px;display:inline-block;padding:4px 10px;border:1px solid #F5F4F0;color:#F5F4F0;font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;">
                ${escapeHtml(badge)}
              </div>
              <h1 style="margin:16px 0 0;font-family:Georgia,serif;font-size:28px;line-height:1.15;color:#F5F4F0;font-weight:400;">
                ${escapeHtml(headline)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.7;color:#D9D7D2;">
              ${bodyHtml}
              ${
                ctaLabel && ctaUrl
                  ? `<div style="margin-top:28px;">
                      <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;background:#F5F4F0;color:#0B0B0B;text-decoration:none;font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;border-radius:2px;">
                        ${escapeHtml(ctaLabel)}
                      </a>
                    </div>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;border-top:1px solid #2A2A2A;font-family:monospace;font-size:11px;color:#6B6B6B;">
              ${escapeHtml(APP_CONFIG.name)} — Automated status notice.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendApplicationReceivedEmail(params: {
  to: string;
  volunteerName: string;
  eventTitle: string;
  applicationId: string;
}) {
  const resend = getResendClient();
  const appUrl = `${SITE_URL}/dashboard/applications/${params.applicationId}`;
  const html = renderEmailShell({
    badge: "Application Received",
    headline: `Submission logged for ${params.eventTitle}`,
    preheader: `We received your volunteer application for ${params.eventTitle}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(params.volunteerName)},</p>
      <p style="margin:0 0 14px;">Your volunteer application for <strong style="color:#F5F4F0;">${escapeHtml(params.eventTitle)}</strong> has been recorded and queued for review.</p>
      <p style="margin:0;">While your application remains pending, you may edit shift availability or download a PDF copy from your dashboard.</p>
    `,
    ctaLabel: "View Application",
    ctaUrl: appUrl,
  });

  if (!resend) return { ok: true, skipped: true };
  return resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `${APP_CONFIG.name}: Application received for ${params.eventTitle}`,
    html,
  });
}

export async function sendApplicationAcceptedEmail(params: {
  to: string;
  volunteerName: string;
  eventTitle: string;
  roleName: string;
  confirmedDays: string[];
  callTime?: string;
  venue: string;
  applicationId: string;
  adminMessage?: string;
}) {
  const resend = getResendClient();
  const passUrl = `${SITE_URL}/dashboard/applications/${params.applicationId}`;
  const daysList = params.confirmedDays.length
    ? params.confirmedDays.map((d) => `<li>${escapeHtml(d)}</li>`).join("")
    : "<li>See your digital pass for confirmed shift dates</li>";

  const html = renderEmailShell({
    badge: "Accepted",
    headline: `Crew confirmation: ${params.eventTitle}`,
    preheader: `Your pass for ${params.eventTitle} is ready. Role: ${params.roleName}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(params.volunteerName)},</p>
      <p style="margin:0 0 16px;">Your application for <strong style="color:#F5F4F0;">${escapeHtml(params.eventTitle)}</strong> has been accepted.</p>
      <div style="background:#1C1C1C;border:1px solid #2A2A2A;padding:16px 20px;margin:0 0 16px;">
        <div style="font-family:monospace;font-size:10px;color:#A8A8A8;text-transform:uppercase;letter-spacing:0.12em;">Assigned Role</div>
        <div style="font-size:18px;color:#F5F4F0;margin-top:4px;">${escapeHtml(params.roleName)}</div>
        <div style="font-size:13px;color:#D9D7D2;margin-top:10px;">Venue: ${escapeHtml(params.venue)}</div>
        ${params.callTime ? `<div style="font-size:13px;color:#D9D7D2;margin-top:4px;">Call Time: ${escapeHtml(params.callTime)}</div>` : ""}
        <div style="font-size:13px;color:#D9D7D2;margin-top:10px;">Confirmed Shifts:</div>
        <ul style="margin:6px 0 0;padding-left:18px;color:#F5F4F0;">${daysList}</ul>
      </div>
      ${
        params.adminMessage
          ? `<p style="margin:0 0 14px;padding:12px 14px;border-left:2px solid #F5F4F0;background:#1C1C1C;color:#F5F4F0;">Note from organiser: ${escapeHtml(params.adminMessage)}</p>`
          : ""
      }
      <p style="margin:0;">Present the QR pass inside your dashboard at crew check-in.</p>
    `,
    ctaLabel: "Open QR Pass",
    ctaUrl: passUrl,
  });

  if (!resend) return { ok: true, skipped: true };
  return resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `${APP_CONFIG.name}: Confirmed for ${params.eventTitle}`,
    html,
  });
}

export async function sendApplicationWaitlistedEmail(params: {
  to: string;
  volunteerName: string;
  eventTitle: string;
  applicationId: string;
  adminMessage?: string;
}) {
  const resend = getResendClient();
  const appUrl = `${SITE_URL}/dashboard/applications/${params.applicationId}`;
  const html = renderEmailShell({
    badge: "Waitlisted",
    headline: `Waitlist update for ${params.eventTitle}`,
    preheader: `You have been placed on the waitlist for ${params.eventTitle}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(params.volunteerName)},</p>
      <p style="margin:0 0 14px;">Our primary roster for <strong style="color:#F5F4F0;">${escapeHtml(params.eventTitle)}</strong> is currently full, and your application has been placed on the waitlist.</p>
      ${
        params.adminMessage
          ? `<p style="margin:0 0 14px;padding:12px 14px;border-left:2px solid #A8A8A8;background:#1C1C1C;color:#F5F4F0;">${escapeHtml(params.adminMessage)}</p>`
          : ""
      }
      <p style="margin:0;">If a slot opens, we will notify you directly.</p>
    `,
    ctaLabel: "View Status",
    ctaUrl: appUrl,
  });

  if (!resend) return { ok: true, skipped: true };
  return resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `${APP_CONFIG.name}: Waitlisted for ${params.eventTitle}`,
    html,
  });
}

export async function sendApplicationRejectedEmail(params: {
  to: string;
  volunteerName: string;
  eventTitle: string;
  adminMessage?: string;
}) {
  const resend = getResendClient();
  const html = renderEmailShell({
    badge: "Roster Closed",
    headline: `Application update for ${params.eventTitle}`,
    preheader: `An update on your volunteer application for ${params.eventTitle}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(params.volunteerName)},</p>
      <p style="margin:0 0 14px;">Thank you for applying to volunteer at <strong style="color:#F5F4F0;">${escapeHtml(params.eventTitle)}</strong>. All crew positions for this edition have been filled.</p>
      ${
        params.adminMessage
          ? `<p style="margin:0 0 14px;padding:12px 14px;border-left:2px solid #6B6B6B;background:#1C1C1C;color:#F5F4F0;">${escapeHtml(params.adminMessage)}</p>`
          : ""
      }
      <p style="margin:0;">New productions are posted throughout the term on your dashboard.</p>
    `,
    ctaLabel: "View Open Events",
    ctaUrl: `${SITE_URL}/dashboard`,
  });

  if (!resend) return { ok: true, skipped: true };
  return resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `${APP_CONFIG.name}: Application update for ${params.eventTitle}`,
    html,
  });
}

export async function sendCallTimeReminderEmail(params: {
  to: string;
  volunteerName: string;
  eventTitle: string;
  dayLabel: string;
  callTime: string;
  venue: string;
  roleName: string;
  applicationId: string;
}) {
  const resend = getResendClient();
  const passUrl = `${SITE_URL}/dashboard/applications/${params.applicationId}`;
  const html = renderEmailShell({
    badge: "24h Call Reminder",
    headline: `Tomorrow: ${params.eventTitle}`,
    preheader: `Call time ${params.callTime} at ${params.venue}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;">Hello ${escapeHtml(params.volunteerName)},</p>
      <p style="margin:0 0 16px;">Reminder for your scheduled shift at <strong style="color:#F5F4F0;">${escapeHtml(params.eventTitle)}</strong> (${escapeHtml(params.dayLabel)}).</p>
      <div style="background:#1C1C1C;border:1px solid #2A2A2A;padding:16px 20px;margin:0 0 16px;">
        <div>Role: ${escapeHtml(params.roleName)}</div>
        <div style="margin-top:6px;">Call Time: ${escapeHtml(params.callTime)} (arrive 15 mins early)</div>
        <div style="margin-top:6px;">Venue: ${escapeHtml(params.venue)}</div>
      </div>
      <p style="margin:0;">Bring your physical College ID and your digital QR pass.</p>
    `,
    ctaLabel: "Open QR Pass",
    ctaUrl: passUrl,
  });

  if (!resend) return { ok: true, skipped: true };
  return resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `${APP_CONFIG.name}: 24h call reminder for ${params.eventTitle}`,
    html,
  });
}
