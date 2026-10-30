import { Router } from "express";
import { z } from "zod";
import { acceptAdminInvitation, validateAdminInvitation } from "../auth/admin-auth-service.js";
import { parseInput } from "../auth/validation.js";
import { requireJsonBody } from "../middleware/auth.js";
import {
  createInvitationTokenRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";

const tokenSchema = z.object({
  token: z.string().min(32).max(256),
}).strict();

const acceptanceSchema = tokenSchema.extend({
  displayName: z.string().trim().min(1).max(120),
  password: z.string().min(12).max(128),
  confirmPassword: z.string().min(12).max(128),
}).strict();

export function createAdminInvitationsRouter(options: {
  rateLimitStoreFactory?: RateLimitStoreFactory;
} = {}): Router {
  const router = Router();
  const limiter = createInvitationTokenRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/validate",
    limiter,
    requireJsonBody,
    async (request, response, next) => {
      try {
        const input = parseInput(tokenSchema, request.body);
        const invitation = await validateAdminInvitation(input.token);
        response.status(200).json({ data: invitation });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/accept",
    limiter,
    requireJsonBody,
    async (request, response, next) => {
      try {
        const input = parseInput(acceptanceSchema, request.body);
        await acceptAdminInvitation({ ...input, requestId: String(request.id) });
        response.status(201).json({
          data: {
            message: "Administrator account created. You can now sign in.",
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
