import type { Request, Response } from "express";
import { ipKeyGenerator, rateLimit, type Store } from "express-rate-limit";

function sendRateLimitError(request: Request, response: Response): void {
  response.setHeader("Cache-Control", "no-store");
  response.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
      requestId: request.id,
    },
  });
}

export type RateLimitStoreFactory = (namespace: string) => Store;

const sharedOptions = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  passOnStoreError: false,
  handler: sendRateLimitError,
};

export function createLoginRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 15 * 60_000,
    limit: 10,
    skipSuccessfulRequests: true,
    store: storeFactory?.("login"),
  });
}

export function createPasswordRecoveryRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 5,
    store: storeFactory?.("password-recovery"),
  });
}

export function createPasswordResetRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 10,
    store: storeFactory?.("password-reset"),
  });
}

export function createAdminInvitationRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 5,
    keyGenerator: (request) =>
      request.auth
        ? `admin:${request.auth.user.id}`
        : ipKeyGenerator(request.ip ?? ""),
    store: storeFactory?.("admin-invitation-create"),
  });
}

export function createInvitationTokenRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 15 * 60_000,
    limit: 20,
    store: storeFactory?.("admin-invitation-token"),
  });
}

export function createLikeRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 10 * 60_000,
    limit: 120,
    store: storeFactory?.("article-likes"),
  });
}

export function createCommentRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 15 * 60_000,
    limit: 12,
    store: storeFactory?.("article-comments"),
  });
}

export function createConversationRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 5,
    store: storeFactory?.("guest-conversations"),
  });
}

export function createGuestMessageRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 15 * 60_000,
    limit: 20,
    store: storeFactory?.("guest-messages"),
  });
}

export function createSubscriptionRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 10,
    store: storeFactory?.("subscriptions"),
  });
}

export function createAnalyticsTrackRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60_000,
    limit: 60,
    store: storeFactory?.("analytics-track"),
  });
}

export function createAnalyticsShareRateLimiter(
  storeFactory?: RateLimitStoreFactory,
) {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60_000,
    limit: 20,
    store: storeFactory?.("analytics-share"),
  });
}
