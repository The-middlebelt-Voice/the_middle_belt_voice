import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { getEmailAdapter, type SendResult } from "./adapter.js";
import {
  renderArticleAlertEmail,
  renderAdminInvitationEmail,
  renderManageEmail,
  renderPasswordResetEmail,
  renderUnsubscribeEmail,
  renderVerificationEmail,
  type ArticleAlertData,
} from "./templates.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the public site base URL, falling back to the first CORS origin
 * when EMAIL_SITE_BASE_URL is not set.
 */
function getSiteBaseUrl(): string {
  const corsOrigin = (env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(/[\s,;|]+/)[0]
    ?.trim();
  const baseUrl = env.EMAIL_SITE_BASE_URL ?? corsOrigin ?? "http://localhost:3000";
  const parsedUrl = new URL(baseUrl);

  if (
    env.NODE_ENV === "production" &&
    (parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname === "localhost" ||
      parsedUrl.hostname.endsWith(".localhost") ||
      parsedUrl.hostname === "127.0.0.1" ||
      parsedUrl.hostname === "[::1]")
  ) {
    throw new Error("Email links require the public HTTPS website URL in production.");
  }

  return baseUrl.replace(/\/$/, "");
}

const VERIFY_TOKEN_TTL_HOURS = 48;

// ─── Transactional email senders ─────────────────────────────────────────────

/**
 * Sends a subscription verification email containing a single-use link.
 * The raw token is passed in; the caller is responsible for it being
 * hashed in the database and never exposed in logs.
 */
export async function sendVerificationEmail(
  to: string,
  verificationToken: string,
  categoryNames: string[],
): Promise<SendResult> {
  const base = getSiteBaseUrl();
  const verificationUrl = `${base}/subscribe/verify?token=${encodeURIComponent(verificationToken)}`;

  const { subject, html, text } = renderVerificationEmail({
    verificationUrl,
    categoryNames,
    expiresHours: VERIFY_TOKEN_TTL_HOURS,
  });

  try {
    return await getEmailAdapter().send({ to, subject, html, text });
  } catch (error) {
    logger.error(
      { err: error, to },
      "Failed to send verification email",
    );
    throw error;
  }
}

/**
 * Sends a manage-preferences email. Does not consume any token — the caller
 * must have already generated and stored a manage token.
 */
export async function sendManageEmail(
  to: string,
  manageToken: string,
): Promise<SendResult> {
  const base = getSiteBaseUrl();
  const manageUrl = `${base}/subscribe/manage?token=${encodeURIComponent(manageToken)}`;

  const { subject, html, text } = renderManageEmail({ manageUrl });

  try {
    return await getEmailAdapter().send({ to, subject, html, text });
  } catch (error) {
    logger.error(
      { err: error, to },
      "Failed to send manage-preferences email",
    );
    throw error;
  }
}

/**
 * Sends an unsubscribe-confirmation email after a reader has been removed
 * from all category alerts.
 */
export async function sendUnsubscribeEmail(to: string): Promise<SendResult> {
  const base = getSiteBaseUrl();
  const { subject, html, text } = renderUnsubscribeEmail({ siteBaseUrl: base });

  try {
    return await getEmailAdapter().send({ to, subject, html, text });
  } catch (error) {
    logger.error(
      { err: error, to },
      "Failed to send unsubscribe confirmation email",
    );
    throw error;
  }
}

/**
 * Sends an article alert to a single subscriber.
 * The caller must generate the manage and unsubscribe URLs using valid tokens.
 */
export async function sendArticleAlertEmail(
  to: string,
  data: ArticleAlertData,
): Promise<SendResult> {
  const { subject, html, text } = renderArticleAlertEmail(data);

  try {
    return await getEmailAdapter().send({ to, subject, html, text });
  } catch (error) {
    logger.error(
      { err: error, to, articleUrl: data.articleUrl },
      "Failed to send article alert email",
    );
    throw error;
  }
}

/**
 * Emails an administrator a one-time password reset link.
 *
 * The token is placed in the URL fragment (#token=...), matching the
 * admin:reset-link CLI, so it is not sent to servers in request logs or
 * Referer headers. The raw token is never logged.
 */
export async function sendPasswordResetEmail(
  to: string,
  rawToken: string,
  expiresAt: Date,
): Promise<SendResult> {
  const resetUrl = new URL("/admin/reset-password", getSiteBaseUrl());
  resetUrl.hash = new URLSearchParams({ token: rawToken }).toString();

  const expiresMinutes = Math.max(
    1,
    Math.round((expiresAt.getTime() - Date.now()) / 60_000),
  );

  const { subject, html, text } = renderPasswordResetEmail({
    resetUrl: resetUrl.toString(),
    expiresMinutes,
  });

  try {
    return await getEmailAdapter().send({ to, subject, html, text });
  } catch (error) {
    logger.error({ err: error, to }, "Failed to send password reset email");
    throw error;
  }
}

export async function sendAdminInvitationEmail(
  to: string,
  rawToken: string,
  inviterName: string,
  expiresAt: Date,
): Promise<SendResult> {
  const invitationUrl = new URL("/admin/accept-invitation", getSiteBaseUrl());
  invitationUrl.hash = new URLSearchParams({ token: rawToken }).toString();
  const expiresHours = Math.max(
    1,
    Math.ceil((expiresAt.getTime() - Date.now()) / 3_600_000),
  );
  const { subject, html, text } = renderAdminInvitationEmail({
    invitationUrl: invitationUrl.toString(),
    inviterName,
    expiresHours,
  });

  try {
    const result = await getEmailAdapter().send({ to, subject, html, text });
    if (result.accepted !== true) {
      throw new Error("The configured email provider did not accept the invitation.");
    }
    return result;
  } catch (error) {
    logger.error({ err: error, to }, "Failed to send administrator invitation");
    throw error;
  }
}
