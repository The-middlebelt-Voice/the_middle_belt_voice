import { Router } from "express";
import { parseInput } from "../auth/validation.js";
import { env } from "../config/env.js";
import { requireJsonBody } from "../middleware/auth.js";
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

      // In development, include the raw token in the response so the flow can
      // be exercised without an email provider. In production the token is
      // omitted and the email delivery phase is responsible for sending it.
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

    // Issue a manage token for the response so the reader can immediately
    // update preferences from the confirmation page.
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
