import { Router } from "express";
import { Op, col, fn } from "sequelize";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { ArticleAlertSent } from "../models/article-alert-sent.js";
import { AuditLog } from "../models/audit-log.js";
import { AdminUser } from "../models/admin-user.js";
import { Category } from "../models/category.js";
import { EmailSubscription as Subscription } from "../models/email-subscription.js";
import { SubscriptionCategory } from "../models/subscription-category.js";
import { maskEmail } from "../subscriptions/service.js";

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  status: z.enum(["pending", "active", "unsubscribed"]).optional(),
  q: z.string().trim().max(320).optional(),
  category: z.string().uuid().optional(),
});

const subscriptionParamsSchema = z.object({
  id: z.string().uuid(),
});

const activityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

function serializeSubscription(
  subscription: Subscription,
  lastSentAt: Date | null,
) {
  return {
    id: subscription.id,
    email: subscription.email,
    status: subscription.status,
    source: subscription.source,
    consentAt: subscription.consentAt,
    verifiedAt: subscription.verifiedAt,
    unsubscribedAt: subscription.unsubscribedAt,
    createdAt: subscription.createdAt,
    updatedAt: subscription.updatedAt,
    lastSentAt,
    categories: (subscription.categories ?? []).map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
    })),
  };
}

export function createAdminSubscriptionsRouter(): Router {
  const router = Router();
  router.use(requireAuth);

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get(
    "/summary",
    requirePermission("subscriptions:read"),
    async (_request, response, next) => {
      try {
        const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

        const [total, pending, active, unsubscribed, newLast30Days, unsubscribedLast30Days] =
          await Promise.all([
            Subscription.count(),
            Subscription.count({ where: { status: "pending" } }),
            Subscription.count({ where: { status: "active" } }),
            Subscription.count({ where: { status: "unsubscribed" } }),
            Subscription.count({ where: { createdAt: { [Op.gte]: last30Days } } }),
            Subscription.count({
              where: { unsubscribedAt: { [Op.gte]: last30Days } },
            }),
          ]);

        response.status(200).json({
          data: {
            total,
            pending,
            active,
            unsubscribed,
            newLast30Days,
            unsubscribedLast30Days,
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/",
    requirePermission("subscriptions:read"),
    async (request, response, next) => {
      try {
        const query = parseInput(listQuerySchema, request.query);
        const where: Record<string, unknown> = {};

        if (query.status) {
          where.status = query.status;
        }

        if (query.q) {
          where.email = { [Op.iLike]: `%${query.q}%` };
        }

        if (query.category) {
          const rows = await SubscriptionCategory.findAll({
            where: { categoryId: query.category },
            attributes: ["subscriptionId"],
          });
          where.id = { [Op.in]: rows.map((row) => row.subscriptionId) };
        }

        const { rows, count } = await Subscription.findAndCountAll({
          where,
          limit: query.limit,
          offset: query.offset,
          order: [["createdAt", "DESC"]],
          distinct: true,
          include: [
            {
              model: Category,
              as: "categories",
              attributes: ["id", "name", "slug"],
              through: { attributes: [] },
              required: false,
            },
          ],
        });

        const ids = rows.map((row) => row.id);
        const lastSentRows = ids.length
          ? await ArticleAlertSent.findAll({
              where: { subscriptionId: { [Op.in]: ids } },
              attributes: [
                "subscriptionId",
                [fn("max", col("created_at")), "lastSentAt"],
              ],
              group: ["subscriptionId"],
              raw: true,
            })
          : [];
        const lastSentBySubscription = new Map(
          (
            lastSentRows as unknown as Array<{
              subscriptionId: string;
              lastSentAt: string | null;
            }>
          ).map((row) => [
            row.subscriptionId,
            row.lastSentAt ? new Date(row.lastSentAt) : null,
          ]),
        );

        response.status(200).json({
          data: rows.map((subscription) =>
            serializeSubscription(
              subscription,
              lastSentBySubscription.get(subscription.id) ?? null,
            ),
          ),
          meta: {
            total: count,
            limit: query.limit,
            offset: query.offset,
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/activity",
    requirePermission("subscriptions:read"),
    async (request, response, next) => {
      try {
        const { limit } = parseInput(activityQuerySchema, request.query);
        const logs = await AuditLog.findAll({
          where: { entityType: "email_subscription" },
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
          limit,
        });

        const subscriptionIds = Array.from(
          new Set(
            logs
              .map((log) => log.entityId)
              .filter((id): id is string => id !== null),
          ),
        );
        const subscriptions = subscriptionIds.length
          ? await Subscription.findAll({
              where: { id: { [Op.in]: subscriptionIds } },
              attributes: ["id", "email"],
            })
          : [];
        const emailBySubscription = new Map(
          subscriptions.map((subscription) => [
            subscription.id,
            subscription.email,
          ]),
        );

        response.status(200).json({
          data: logs.map((log) => {
            const email = log.entityId
              ? emailBySubscription.get(log.entityId)
              : undefined;

            return {
              id: log.id,
              action: log.action,
              email: email ? maskEmail(email) : null,
              createdAt: log.createdAt,
              actor: log.actor
                ? { id: log.actor.id, displayName: log.actor.displayName }
                : null,
            };
          }),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/:id/history",
    requirePermission("subscriptions:read"),
    async (request, response, next) => {
      try {
        const { id } = parseInput(subscriptionParamsSchema, request.params);
        const subscription = await Subscription.findByPk(id, {
          attributes: ["id"],
        });

        if (!subscription) {
          throw new ApiError(
            404,
            "SUBSCRIPTION_NOT_FOUND",
            "Subscription not found.",
          );
        }

        const logs = await AuditLog.findAll({
          where: { entityType: "email_subscription", entityId: id },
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
          limit: 100,
        });

        response.status(200).json({
          data: logs.map((log) => ({
            id: log.id,
            action: log.action,
            metadata: log.metadata,
            createdAt: log.createdAt,
            actor: log.actor
              ? { id: log.actor.id, displayName: log.actor.displayName }
              : null,
          })),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
