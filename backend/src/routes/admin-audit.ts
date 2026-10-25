import { Router } from "express";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { AdminUser } from "../models/admin-user.js";
import { AuditLog } from "../models/audit-log.js";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export function createAdminAuditRouter(): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get(
    "/",
    requireAuth,
    requirePermission("audit:read"),
    async (request, response) => {
      const query = parseInput(querySchema, request.query);
      const logs = await AuditLog.findAll({
        include: [
          {
            model: AdminUser,
            as: "actor",
            required: false,
            attributes: ["id", "displayName"],
          },
        ],
        order: [
          ["createdAt", "DESC"],
          ["id", "DESC"],
        ],
        limit: query.limit,
      });

      response.status(200).json({
        data: logs.map((log) => ({
          id: log.id,
          action: log.action,
          entityType: log.entityType,
          entityId: log.entityId,
          metadata: log.metadata,
          requestId: log.requestId,
          createdAt: log.createdAt,
          actor: log.actor
            ? {
                id: log.actor.id,
                displayName: log.actor.displayName,
              }
            : null,
        })),
      });
    },
  );

  return router;
}
