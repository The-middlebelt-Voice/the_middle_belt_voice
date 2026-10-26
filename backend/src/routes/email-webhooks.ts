/**
 * POST /api/webhooks/email
 *
 * Receives delivery, bounce, complaint, and suppression webhook events from
 * the transactional email provider.
 *
 * The endpoint verifies an HMAC-SHA256 signature supplied in the
 * X-Email-Signature header. The secret comes from EMAIL_WEBHOOK_SECRET.
 * When the secret is not configured, the endpoint returns 501.
 *
 * Provider-specific adapters:
 * The payload format is kept generic (type + email + optional metadata) so
 * that different providers can be normalised to the same shape in a thin
 * provider adapter before reaching this handler. See the README for details
 * on configuring your specific provider.
 *
 * Supported event types:
 *  - "bounce"     — hard or soft bounce; email added to suppressions.
 *  - "complaint"  — spam complaint; email added to suppressions.
 *  - "delivery"   — successful delivery; no action required.
 *  - "unsubscribe"— provider-level unsubscribe; email added to suppressions.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { normalizeEmail } from "../auth/validation.js";
import { EmailSubscription } from "../models/email-subscription.js";
import { EmailSuppression } from "../models/email-suppression.js";

// ─── Validation ───────────────────────────────────────────────────────────────

const webhookEventSchema = z.object({
  type: z.enum(["bounce", "complaint", "delivery", "unsubscribe"]),
  email: z.string().email(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

type WebhookEvent = z.infer<typeof webhookEventSchema>;
type SuppressionReason = "bounce" | "complaint" | "unsubscribe";

// ─── Signature verification ───────────────────────────────────────────────────

function computeSignature(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function verifySignature(
  secret: string,
  payload: string,
  signature: string,
): boolean {
  const expected = computeSignature(secret, payload);

  try {
    return timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signature.replace(/^sha256=/, ""), "hex"),
    );
  } catch {
    return false;
  }
}

// ─── Event handling ───────────────────────────────────────────────────────────

async function handleSuppressionEvent(
  email: string,
  reason: SuppressionReason,
): Promise<void> {
  const normalized = normalizeEmail(email);

  await EmailSuppression.findOrCreate({
    where: { email: normalized },
    defaults: {
      email: normalized,
      reason,
      source: "webhook",
    },
  });

  // Mark any active subscription as unsubscribed.
  const subscription = await EmailSubscription.findOne({
    where: { email: normalized, status: ["active", "pending"] },
  });

  if (subscription && subscription.status !== "unsubscribed") {
    await subscription.update({
      status: "unsubscribed",
      unsubscribedAt: new Date(),
    });
  }

  logger.info(
    { email: normalized, reason },
    "Email webhook: suppression recorded",
  );
}

async function handleWebhookEvent(event: WebhookEvent): Promise<void> {
  switch (event.type) {
    case "bounce":
      await handleSuppressionEvent(event.email, "bounce");
      break;
    case "complaint":
      await handleSuppressionEvent(event.email, "complaint");
      break;
    case "unsubscribe":
      await handleSuppressionEvent(event.email, "unsubscribe");
      break;
    case "delivery":
      // Delivery confirmation — no action required for now.
      logger.debug({ email: event.email }, "Email webhook: delivery confirmed");
      break;
  }
}

// ─── Router ───────────────────────────────────────────────────────────────────

export function createEmailWebhookRouter(): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post("/email", async (request: Request, response: Response) => {
    const secret = env.EMAIL_WEBHOOK_SECRET;

    if (!secret) {
      response.status(501).json({
        error: {
          code: "WEBHOOK_NOT_CONFIGURED",
          message:
            "Email webhook processing is not configured. Set EMAIL_WEBHOOK_SECRET to enable it.",
        },
      });
      return;
    }

    // Verify signature. The raw body must be available as a string/Buffer.
    const rawBody: string =
      typeof request.body === "string"
        ? request.body
        : JSON.stringify(request.body);

    const signature = String(
      request.headers["x-email-signature"] ?? "",
    ).trim();

    if (!signature) {
      response.status(401).json({
        error: {
          code: "MISSING_SIGNATURE",
          message: "The X-Email-Signature header is required.",
        },
      });
      return;
    }

    if (!verifySignature(secret, rawBody, signature)) {
      logger.warn("Email webhook: invalid signature");
      response.status(401).json({
        error: {
          code: "INVALID_SIGNATURE",
          message: "The webhook signature could not be verified.",
        },
      });
      return;
    }

    // Parse body.
    let body: unknown;

    try {
      body = typeof request.body === "string" ? JSON.parse(request.body) : request.body;
    } catch {
      response.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "The request body is not valid JSON.",
        },
      });
      return;
    }

    const parsed = webhookEventSchema.safeParse(body);

    if (!parsed.success) {
      response.status(422).json({
        error: {
          code: "INVALID_PAYLOAD",
          message: "The webhook payload is missing required fields.",
        },
      });
      return;
    }

    await handleWebhookEvent(parsed.data);

    response.status(200).json({ data: { acknowledged: true } });
  });

  return router;
}
