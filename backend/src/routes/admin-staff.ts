import { Router } from "express";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import {
  createAdminInvitation,
  listAdminAccountsAndInvitations,
} from "../auth/admin-auth-service.js";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
  requireJsonBody,
  requirePermission,
} from "../middleware/auth.js";
import {
  createAdminInvitationRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";
import { emailSchema } from "../auth/validation.js";

const invitationSchema = z.object({ email: emailSchema }).strict();

export function createAdminStaffRouter(options: {
  rateLimitStoreFactory?: RateLimitStoreFactory;
} = {}): Router {
  const router = Router();
  const inviteLimiter = createAdminInvitationRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use(requireAuth, requirePermission("staff:manage"));
  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get("/", async (_request, response, next) => {
    try {
      const data = await listAdminAccountsAndInvitations();
      response.status(200).json({ data });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/invitations",
    inviteLimiter,
    requireCsrf,
    requireJsonBody,
    async (request, response, next) => {
      try {
        const input = parseInput(invitationSchema, request.body);
        const auth = getAuthContext(request);
        const invitation = await createAdminInvitation(
          input.email,
          auth.user,
          String(request.id),
        );
        response.status(201).json({
          data: {
            invitation,
            message: "Invitation email accepted for delivery.",
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
