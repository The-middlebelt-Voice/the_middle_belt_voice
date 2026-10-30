/**
 * Email templates for The Middle Belt Voice.
 *
 * All templates produce both an HTML version (for email clients that support it)
 * and a plain-text fallback. Links are never hidden in images or behind tracking
 * redirects — the raw URL is always visible in both versions.
 *
 * The HTML is intentionally simple (table-free, inline-style) for maximum
 * compatibility across email clients.
 */

const BRAND_NAME = "The Middle Belt Voice";
const BRAND_COLOR = "#003366"; // navy
const ACCENT_COLOR = "#c9a84c"; // gold

/**
 * Wraps an email body in the shared layout.
 * `footer` is optional plain text; when omitted, the default subscriber
 * footer is used.
 */
function htmlWrap(title: string, body: string, footer?: string): string {
  const footerText =
    footer !== undefined
      ? escHtml(footer)
      : `You are receiving this message because you subscribed at ${escHtml(BRAND_NAME)}.
        You can unsubscribe at any time using the link above.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Georgia,serif;color:#222;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-top:4px solid ${ACCENT_COLOR};">
    <div style="padding:28px 32px 12px;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:${ACCENT_COLOR};font-family:sans-serif;">
        ${escHtml(BRAND_NAME)}
      </p>
    </div>
    <div style="padding:4px 32px 32px;">
      ${body}
    </div>
    <div style="padding:20px 32px;border-top:1px solid #e8e8e8;font-size:12px;color:#888;font-family:sans-serif;">
      <p style="margin:0;">
        ${footerText}
      </p>
    </div>
  </div>
</body>
</html>`;
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function btn(href: string, label: string): string {
  return `<a href="${escHtml(href)}"
    style="display:inline-block;margin:20px 0 8px;padding:12px 24px;
           background:${BRAND_COLOR};color:#fff;text-decoration:none;
           font-family:sans-serif;font-size:14px;font-weight:bold;
           border-radius:4px;">${escHtml(label)}</a>`;
}

// ─── Verification email ────────────────────────────────────────────────────────

export interface VerificationEmailData {
  verificationUrl: string;
  categoryNames: string[];
  expiresHours: number;
}

export function renderVerificationEmail(
  data: VerificationEmailData,
): { subject: string; html: string; text: string } {
  const subject = `Confirm your subscription to ${BRAND_NAME}`;
  const categoryList =
    data.categoryNames.length > 0
      ? data.categoryNames.join(", ")
      : "selected categories";

  const html = htmlWrap(
    subject,
    `<h1 style="margin:0 0 16px;font-size:24px;color:${BRAND_COLOR};">
      Confirm your subscription
    </h1>
    <p style="margin:0 0 12px;line-height:1.6;">
      You requested to receive email alerts from <strong>${escHtml(BRAND_NAME)}</strong>
      for the following topics: <strong>${escHtml(categoryList)}</strong>.
    </p>
    <p style="margin:0 0 8px;line-height:1.6;">
      Click the button below to confirm your subscription. The link expires in
      ${escHtml(String(data.expiresHours))} hours.
    </p>
    ${btn(data.verificationUrl, "Confirm subscription")}
    <p style="margin:16px 0 0;font-size:13px;color:#666;font-family:sans-serif;word-break:break-all;">
      Or copy this link: <a href="${escHtml(data.verificationUrl)}" style="color:${BRAND_COLOR};">${escHtml(data.verificationUrl)}</a>
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#888;font-family:sans-serif;">
      If you did not request this, ignore this message. No subscription will be
      activated without your confirmation.
    </p>`,
  );

  const text = [
    subject,
    "",
    `You requested to receive email alerts from ${BRAND_NAME}`,
    `for the following topics: ${categoryList}.`,
    "",
    "Click the link below to confirm your subscription.",
    `The link expires in ${data.expiresHours} hours.`,
    "",
    data.verificationUrl,
    "",
    "If you did not request this, ignore this message.",
  ].join("\n");

  return { subject, html, text };
}

// ─── Manage-preferences email ─────────────────────────────────────────────────

export interface ManageEmailData {
  manageUrl: string;
}

export function renderManageEmail(
  data: ManageEmailData,
): { subject: string; html: string; text: string } {
  const subject = `Manage your ${BRAND_NAME} subscription`;

  const html = htmlWrap(
    subject,
    `<h1 style="margin:0 0 16px;font-size:24px;color:${BRAND_COLOR};">
      Manage your subscription
    </h1>
    <p style="margin:0 0 12px;line-height:1.6;">
      Use the link below to update the topics you follow or unsubscribe from all
      category alerts.
    </p>
    ${btn(data.manageUrl, "Manage preferences")}
    <p style="margin:16px 0 0;font-size:13px;color:#666;font-family:sans-serif;word-break:break-all;">
      Or copy this link: <a href="${escHtml(data.manageUrl)}" style="color:${BRAND_COLOR};">${escHtml(data.manageUrl)}</a>
    </p>`,
  );

  const text = [
    subject,
    "",
    "Use the link below to update the topics you follow or",
    "unsubscribe from all category alerts.",
    "",
    data.manageUrl,
  ].join("\n");

  return { subject, html, text };
}

// ─── Unsubscribe-confirmation email ───────────────────────────────────────────

export interface UnsubscribeEmailData {
  siteBaseUrl: string;
}

export function renderUnsubscribeEmail(
  data: UnsubscribeEmailData,
): { subject: string; html: string; text: string } {
  const subject = `You've been unsubscribed from ${BRAND_NAME}`;

  const html = htmlWrap(
    subject,
    `<h1 style="margin:0 0 16px;font-size:24px;color:${BRAND_COLOR};">
      You've been unsubscribed
    </h1>
    <p style="margin:0 0 12px;line-height:1.6;">
      Your address has been removed from all <strong>${escHtml(BRAND_NAME)}</strong>
      category alerts. You will not receive further emails from us.
    </p>
    <p style="margin:0 0 8px;line-height:1.6;">
      If you change your mind, you can
      <a href="${escHtml(data.siteBaseUrl)}/subscribe" style="color:${BRAND_COLOR};">
        subscribe again</a> at any time.
    </p>`,
  );

  const text = [
    subject,
    "",
    `Your address has been removed from all ${BRAND_NAME} category alerts.`,
    "You will not receive further emails from us.",
    "",
    `To subscribe again: ${data.siteBaseUrl}/subscribe`,
  ].join("\n");

  return { subject, html, text };
}

// ─── Article alert email ──────────────────────────────────────────────────────

export interface ArticleAlertData {
  articleTitle: string;
  articleExcerpt: string | null;
  articleUrl: string;
  categoryName: string;
  authorByline: string | null;
  manageUrl: string;
  unsubscribeUrl: string;
}

export function renderArticleAlertEmail(
  data: ArticleAlertData,
): { subject: string; html: string; text: string } {
  const subject = `New: ${data.articleTitle} — ${BRAND_NAME}`;
  const byline = data.authorByline ? ` · ${data.authorByline}` : "";
  const excerptHtml = data.articleExcerpt
    ? `<p style="margin:12px 0;line-height:1.6;color:#444;font-style:italic;">
        ${escHtml(data.articleExcerpt)}
      </p>`
    : "";
  const excerptText = data.articleExcerpt ? `\n${data.articleExcerpt}\n` : "";

  const html = htmlWrap(
    subject,
    `<p style="margin:0 0 4px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${ACCENT_COLOR};font-family:sans-serif;">
      ${escHtml(data.categoryName)}${escHtml(byline)}
    </p>
    <h1 style="margin:6px 0 12px;font-size:26px;line-height:1.25;color:${BRAND_COLOR};">
      ${escHtml(data.articleTitle)}
    </h1>
    ${excerptHtml}
    ${btn(data.articleUrl, "Read article")}
    <p style="margin:16px 0 0;font-size:13px;color:#666;font-family:sans-serif;word-break:break-all;">
      Or copy: <a href="${escHtml(data.articleUrl)}" style="color:${BRAND_COLOR};">${escHtml(data.articleUrl)}</a>
    </p>
    <hr style="margin:24px 0;border:none;border-top:1px solid #eee;" />
    <p style="margin:0;font-size:12px;color:#999;font-family:sans-serif;">
      You received this because you follow the <strong>${escHtml(data.categoryName)}</strong> category.
      <a href="${escHtml(data.manageUrl)}" style="color:#999;">Update preferences</a>
      &nbsp;·&nbsp;
      <a href="${escHtml(data.unsubscribeUrl)}" style="color:#999;">Unsubscribe</a>
    </p>`,
  );

  const text = [
    `${data.categoryName}${byline}`,
    data.articleTitle,
    excerptText,
    data.articleUrl,
    "",
    `You received this because you follow the "${data.categoryName}" category.`,
    `Update preferences: ${data.manageUrl}`,
    `Unsubscribe: ${data.unsubscribeUrl}`,
  ]
    .join("\n")
    .trim();

  return { subject, html, text };
}

// ─── Password-reset email (administrators) ────────────────────────────────────

export interface PasswordResetEmailData {
  resetUrl: string;
  expiresMinutes: number;
}

export function renderPasswordResetEmail(
  data: PasswordResetEmailData,
): { subject: string; html: string; text: string } {
  const subject = `Reset your ${BRAND_NAME} administrator password`;

  const html = htmlWrap(
    subject,
    `<h1 style="margin:0 0 16px;font-size:24px;color:${BRAND_COLOR};">
      Reset your password
    </h1>
    <p style="margin:0 0 12px;line-height:1.6;">
      A password reset was requested for your administrator account.
      The link below works once and expires in
      ${escHtml(String(data.expiresMinutes))} minutes.
    </p>
    ${btn(data.resetUrl, "Reset password")}
    <p style="margin:16px 0 0;font-size:13px;color:#666;font-family:sans-serif;word-break:break-all;">
      Or copy this link: <a href="${escHtml(data.resetUrl)}" style="color:${BRAND_COLOR};">${escHtml(data.resetUrl)}</a>
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#888;font-family:sans-serif;">
      If you did not request this, ignore this message. Your password will not
      change.
    </p>`,
    "This is a security message for administrators of this site.",
  );

  const text = [
    subject,
    "",
    "A password reset was requested for your administrator account.",
    `The link below works once and expires in ${data.expiresMinutes} minutes.`,
    "",
    data.resetUrl,
    "",
    "If you did not request this, ignore this message.",
  ].join("\n");

  return { subject, html, text };
}

export interface AdminInvitationEmailData {
  invitationUrl: string;
  inviterName: string;
  expiresHours: number;
}

export function renderAdminInvitationEmail(
  data: AdminInvitationEmailData,
): { subject: string; html: string; text: string } {
  const subject = `Invitation to Become an Administrator — ${BRAND_NAME}`;
  const inviter = data.inviterName.trim();
  const invitationText = inviter
    ? `${inviter} invited you to become an administrator of ${BRAND_NAME}.`
    : `You have been invited to become an administrator of ${BRAND_NAME}.`;

  const html = htmlWrap(
    subject,
    `<h1 style="margin:0 0 16px;font-size:24px;color:${BRAND_COLOR};">
      You're invited to administer ${BRAND_NAME}
    </h1>
    <p style="margin:0 0 12px;line-height:1.6;">${escHtml(invitationText)}</p>
    <p style="margin:0 0 12px;line-height:1.6;">
      Set up your account using the secure invitation link below. It expires in
      ${data.expiresHours} hours and can only be used once.
    </p>
    ${btn(data.invitationUrl, "Set up administrator account")}
    <p style="margin:16px 0 0;font-size:13px;color:#666;font-family:sans-serif;word-break:break-all;">
      Or copy this link: <a href="${escHtml(data.invitationUrl)}" style="color:${BRAND_COLOR};">${escHtml(data.invitationUrl)}</a>
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#888;font-family:sans-serif;">
      If you were not expecting this invitation, please contact The Middle Belt Voice administration and ignore this email.
    </p>`,
    "Administrator invitation for The Middle Belt Voice.",
  );

  const text = [
    subject,
    "",
    invitationText,
    `The invitation link expires in ${data.expiresHours} hours and can only be used once.`,
    "",
    data.invitationUrl,
    "",
    "If you were not expecting this invitation, contact The Middle Belt Voice administration and ignore this email.",
  ].join("\n");

  return { subject, html, text };
}
