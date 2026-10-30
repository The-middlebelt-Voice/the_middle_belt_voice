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
  /** True only when a configured provider accepted the message. */
  accepted?: boolean;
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
      "[EMAIL NO-OP] Would send email — configure BREVO_API_KEY or EMAIL_SMTP_URL to deliver",
    );
    return { messageId: null, accepted: false };
  }

  async close(): Promise<void> {
    // Nothing to tear down.
  }
}

// ─── Brevo API adapter (HTTPS, port 443) ──────────────────────────────────────

/**
 * Sends through Brevo's transactional email HTTP API.
 * Preferred on hosts that block outbound SMTP ports (e.g. Render free tier).
 */
class BrevoApiEmailAdapter implements EmailAdapter {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<SendResult> {
    // Accepts either "name@example.com" or "Display Name <name@example.com>".
    const match = this.from.match(/^\s*(.*?)\s*<(.+)>\s*$/);
    const sender = match
      ? { name: match[1] || undefined, email: match[2] }
      : { email: this.from };

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": this.apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender,
        to: [{ email: message.to }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Brevo API ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json().catch(() => ({}))) as {
      messageId?: string;
    };
    const messageId =
      typeof data.messageId === "string" && data.messageId.length > 0
        ? data.messageId
        : null;

    logger.debug(
      { to: message.to, subject: message.subject, messageId },
      "Email dispatched (Brevo API)",
    );

    return { messageId, accepted: true };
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
    // Timeouts keep a blocked or unreachable SMTP port from hanging requests.
    this.transporter = nodemailer.createTransport(smtpUrl, {
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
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

    const accepted = info.accepted.some((recipient: unknown) => {
      const address =
        typeof recipient === "string"
          ? recipient
          : typeof recipient === "object" && recipient !== null && "address" in recipient
            ? String(recipient.address)
            : "";
      return address.toLowerCase() === message.to.toLowerCase();
    });

    return { messageId, accepted };
  }

  async close(): Promise<void> {
    this.transporter.close();
  }
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let activeAdapter: EmailAdapter | undefined;

/**
 * Returns the shared email adapter instance.
 *
 * Selection order:
 *   1. Brevo API  — when BREVO_API_KEY and EMAIL_FROM are set
 *   2. SMTP       — when EMAIL_SMTP_URL and EMAIL_FROM are set
 *   3. No-op      — otherwise (logs emails without sending them)
 *
 * Call only after environment configuration has been validated.
 */
export function getEmailAdapter(): EmailAdapter {
  if (activeAdapter) {
    return activeAdapter;
  }

  if (env.BREVO_API_KEY && env.EMAIL_FROM) {
    activeAdapter = new BrevoApiEmailAdapter(env.BREVO_API_KEY, env.EMAIL_FROM);
    logger.info({ from: env.EMAIL_FROM }, "Email adapter: Brevo API");
  } else if (env.EMAIL_SMTP_URL && env.EMAIL_FROM) {
    activeAdapter = new SmtpEmailAdapter(env.EMAIL_SMTP_URL, env.EMAIL_FROM);
    logger.info({ from: env.EMAIL_FROM }, "Email adapter: SMTP (nodemailer)");
  } else {
    activeAdapter = new NoopEmailAdapter();
    logger.warn(
      "Email adapter: no-op — set BREVO_API_KEY (or EMAIL_SMTP_URL) and EMAIL_FROM to enable delivery",
    );
  }

  return activeAdapter;
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(
    (env.BREVO_API_KEY || env.EMAIL_SMTP_URL) && env.EMAIL_FROM,
  );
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
