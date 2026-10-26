import nodemailer, { type Transporter } from "nodemailer";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";

// ─── Adapter interface ────────────────────────────────────────────────────────

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendResult {
  /** Provider message ID (e.g. SMTP Message-ID header). Null in no-op mode. */
  messageId: string | null;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<SendResult>;
  close(): Promise<void>;
}

// ─── No-op adapter (development / test) ──────────────────────────────────────

class NoopEmailAdapter implements EmailAdapter {
  async send(message: EmailMessage): Promise<SendResult> {
    logger.info(
      {
        to: message.to,
        subject: message.subject,
      },
      "[EMAIL NO-OP] Would send email — configure EMAIL_SMTP_URL to deliver",
    );
    return { messageId: null };
  }

  async close(): Promise<void> {
    // Nothing to tear down.
  }
}

// ─── SMTP adapter (nodemailer) ────────────────────────────────────────────────

class SmtpEmailAdapter implements EmailAdapter {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(smtpUrl: string, from: string) {
    this.from = from;
    this.transporter = nodemailer.createTransport(smtpUrl);
  }

  async send(message: EmailMessage): Promise<SendResult> {
    const info = await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });

    const messageId =
      typeof info.messageId === "string" && info.messageId.length > 0
        ? info.messageId
        : null;

    logger.debug(
      { to: message.to, subject: message.subject, messageId },
      "Email dispatched",
    );

    return { messageId };
  }

  async close(): Promise<void> {
    this.transporter.close();
  }
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let activeAdapter: EmailAdapter | undefined;

/**
 * Returns the shared email adapter instance.
 * Creates a new SMTP adapter when EMAIL_SMTP_URL is configured, or a no-op
 * adapter (which logs emails without sending them) when it is not.
 *
 * Call only after environment configuration has been validated.
 */
export function getEmailAdapter(): EmailAdapter {
  if (activeAdapter) {
    return activeAdapter;
  }

  if (env.EMAIL_SMTP_URL && env.EMAIL_FROM) {
    activeAdapter = new SmtpEmailAdapter(env.EMAIL_SMTP_URL, env.EMAIL_FROM);
    logger.info(
      { from: env.EMAIL_FROM },
      "Email adapter: SMTP (nodemailer)",
    );
  } else {
    activeAdapter = new NoopEmailAdapter();
    logger.warn(
      "Email adapter: no-op — set EMAIL_SMTP_URL and EMAIL_FROM to enable delivery",
    );
  }

  return activeAdapter;
}

/**
 * Replaces the active adapter — useful in tests to inject a spy or mock.
 * Returns the previous adapter so the caller can restore it.
 */
export function setEmailAdapter(adapter: EmailAdapter): EmailAdapter | undefined {
  const previous = activeAdapter;
  activeAdapter = adapter;
  return previous;
}

/**
 * Closes the active adapter and clears the singleton.
 * Call during graceful server shutdown.
 */
export async function closeEmailAdapter(): Promise<void> {
  if (activeAdapter) {
    await activeAdapter.close();
    activeAdapter = undefined;
  }
}
