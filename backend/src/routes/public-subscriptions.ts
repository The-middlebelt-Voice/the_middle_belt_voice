import { Router } from "express";
import { recordAuditEvent } from "../auth/audit-service.js";
import { parseInput } from "../auth/validation.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { requireJsonBody } from "../middleware/auth.js";
import { Category } from "../models/category.js";
import {
  sendManageEmail,
  sendVerificationEmail,
} from "../email/service.js";
import {
  confirmUnsubscribe,
  loadPreferences,
  loadUnsubscribeContext,
  serializeSubscription,
  subscribe,
  updatePreferences,
  verifySubscription,
} from "../subscriptions/service.js";
import {
  confirmUnsubscribeSchema,
  manageTokenQuerySchema,
  subscribeSchema,
  unsubscribeTokenQuerySchema,
  updatePreferencesSchema,
  verifyTokenQuerySchema,
} from "../subscriptions/validation.js";
import {
  createSubscriptionRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";

export interface PublicSubscriptionRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

// Generic response that does not reveal whether an address is subscribed or
// suppressed. Identical wording is used for both new and duplicate requests.
const SUBSCRIBE_ACCEPTED =
  "If this address is eligible, a verification link will be sent shortly.";

function recordEmailFailure(
  subscriptionId: string,
  stage: string,
  error: unknown,
): void {
  void recordAuditEvent({
    actorId: null,
    action: "subscription.email_failed",
    entityType: "email_subscription",
    entityId: subscriptionId,
    metadata: {
      stage,
      errorName: error instanceof Error ? error.name : "UnknownError",
    },
  }).catch((auditError) => {
    logger.error(
      { err: auditError, subscriptionId, stage },
      "Failed to record subscription email failure",
    );
  });
}

export function createPublicSubscriptionRouter(
  options: PublicSubscriptionRouterOptions = {},
): Router {
  const router = Router();
  const subscribeLimiter = createSubscriptionRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  // ── POST /api/subscribe ────────────────────────────────────────────────────

  router.post(
    "/",
    subscribeLimiter,
    requireJsonBody,
    async (request, response) => {
      const input = parseInput(subscribeSchema, request.body);

      // Honeypot check.
      if (input.website.trim().length > 0) {
        response.status(202).json({ data: { message: SUBSCRIBE_ACCEPTED } });
        return;
      }

      const result = await subscribe({
        email: input.email,
        categoryIds: input.categoryIds,
      });

      // Fire the verification/manage email. Errors are logged but must not
      // affect the HTTP response — the generic message is always returned.
      void (async () => {
        try {
          // Fetch category names for the email template.
          const categories = await Category.findAll({
            where: { id: input.categoryIds },
            attributes: ["name"],
          });
          const categoryNames = categories.map((c) => c.name);

          if (env.NODE_ENV === "production") {
            // In production always send the email.
            await sendVerificationEmail(
              input.email,
              result.verificationToken,
              categoryNames,
            );
          } else {
            // In development/test, log the token so the flow can be tested
            // without an email provider.
            logger.info(
              {
                to: input.email,
                verificationToken: result.verificationToken,
                categoryNames,
              },
              "[EMAIL DEV] Verification email — use verificationToken to test the flow",
            );
          }
        } catch (error) {
          logger.error(
            { err: error, to: input.email },
            "Failed to dispatch subscription verification email",
          );
          recordEmailFailure(result.subscription.id, "verification", error);
        }
      })();

      // In development, include the raw token in the response so the flow can
      // be exercised without an email provider. In production the token is
      // omitted and the email has been sent.
      const devToken =
        env.NODE_ENV !== "production" ? result.verificationToken : undefined;

      response.status(202).json({
        data: {
          message: SUBSCRIBE_ACCEPTED,
          ...(devToken !== undefined ? { verificationToken: devToken } : {}),
        },
      });
    },
  );

  // ── GET /api/subscribe/verify?token=... ────────────────────────────────────

  router.get("/verify", async (request, response) => {
    const query = parseInput(verifyTokenQuerySchema, request.query);
    const result = await verifySubscription(query.token);

    // Fire the manage-preferences email (best-effort, non-blocking).
    void sendManageEmail(result.subscription.email, result.manageToken).catch(
      (error) => {
        logger.error(
          { err: error },
          "Failed to dispatch manage-preferences email after verification",
        );
        recordEmailFailure(result.subscription.id, "manage_preferences", error);
      },
    );

    // Issue a manage token in dev mode so the preferences page can be tested.
    const devManageToken =
      env.NODE_ENV !== "production" ? result.manageToken : undefined;

    response.status(200).json({
      data: {
        ...serializeSubscription(result.subscription, result.categoryIds),
        ...(devManageToken !== undefined ? { manageToken: devManageToken } : {}),
      },
    });
  });

  // ── GET /api/subscribe/manage?token=... ────────────────────────────────────

  router.get("/manage", async (request, response) => {
    const query = parseInput(manageTokenQuerySchema, request.query);
    const result = await loadPreferences(query.token);

    response.status(200).json({
      data: serializeSubscription(result.subscription, result.categoryIds),
    });
  });

  // ── PATCH /api/subscribe/manage ────────────────────────────────────────────

  router.patch("/manage", requireJsonBody, async (request, response) => {
    const input = parseInput(updatePreferencesSchema, request.body);
    const result = await updatePreferences({
      rawToken: input.token,
      categoryIds: input.categoryIds,
    });

    response.status(200).json({
      data: {
        ...serializeSubscription(result.subscription, result.categoryIds),
        message: "Your subscription preferences have been updated.",
      },
    });
  });

  // ── GET /api/subscribe/unsubscribe?token=... ───────────────────────────────

  router.get("/unsubscribe", async (request, response) => {
    const query = parseInput(unsubscribeTokenQuerySchema, request.query);
    const result = await loadUnsubscribeContext(query.token);

    response.status(200).json({ data: { maskedEmail: result.email } });
  });

  // ── POST /api/subscribe/unsubscribe ───────────────────────────────────────

  router.post("/unsubscribe", requireJsonBody, async (request, response) => {
    const input = parseInput(confirmUnsubscribeSchema, request.body);
    const result = await confirmUnsubscribe(input.token);

    response.status(200).json({
      data: {
        maskedEmail: result.email,
        message:
          "You have been unsubscribed. You will no longer receive category alerts at this address.",
      },
    });
  });

  return router;
}
