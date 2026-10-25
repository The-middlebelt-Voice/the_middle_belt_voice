import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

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

const sharedOptions = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  handler: sendRateLimitError,
};

export function createLoginRateLimiter() {
  return rateLimit({
    ...sharedOptions,
    windowMs: 15 * 60_000,
    limit: 10,
    skipSuccessfulRequests: true,
  });
}

export function createPasswordRecoveryRateLimiter() {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 5,
  });
}

export function createPasswordResetRateLimiter() {
  return rateLimit({
    ...sharedOptions,
    windowMs: 60 * 60_000,
    limit: 10,
  });
}
