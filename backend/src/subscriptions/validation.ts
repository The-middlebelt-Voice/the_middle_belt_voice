import { z } from "zod";
import { emailSchema } from "../auth/validation.js";

// ─── Public subscription schemas ──────────────────────────────────────────────

/**
 * Body for POST /subscribe — initial subscription request.
 */
export const subscribeSchema = z
  .object({
    email: emailSchema,
    categoryIds: z
      .array(z.uuid())
      .min(1, "Select at least one category.")
      .max(20, "A subscription may include at most 20 categories."),
    website: z.string().max(200).optional().default(""),
  })
  .strict();

/**
 * Query string for GET /subscribe/verify — one-time token consumption.
 */
export const verifyTokenQuerySchema = z.object({
  token: z.string().min(20).max(256),
});

/**
 * Query string for GET /subscribe/manage — load preferences via token.
 */
export const manageTokenQuerySchema = z.object({
  token: z.string().min(20).max(256),
});

/**
 * Body for PATCH /subscribe/manage — update category preferences.
 */
export const updatePreferencesSchema = z
  .object({
    token: z.string().min(20).max(256),
    categoryIds: z
      .array(z.uuid())
      .min(1, "Select at least one category.")
      .max(20),
  })
  .strict();

/**
 * Query string for GET /subscribe/unsubscribe — load context via token.
 */
export const unsubscribeTokenQuerySchema = z.object({
  token: z.string().min(20).max(256),
});

/**
 * Body for POST /subscribe/unsubscribe — confirm unsubscription.
 */
export const confirmUnsubscribeSchema = z
  .object({
    token: z.string().min(20).max(256),
  })
  .strict();
