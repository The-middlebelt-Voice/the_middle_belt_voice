import { Router } from "express";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { EmailSubscription as Subscription } from "../models/email-subscription.js";
import { SubscriptionCategory } from "../models/subscription-category.js";
import { Category } from "../models/category.js";
import { ArticleAlertSent } from "../models/article-alert-sent.js";
import { Op } from "sequelize";

export function createAdminSubscriptionsRouter(): Router {
  const router = Router();
  router.use(requireAuth);

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get(
    "/",
    requirePermission("subscriptions:read"),
    async (request, response, next) => {
      try {
        const limit = Math.min(Number(request.query.limit) || 50, 200);
        const offset = Math.max(Number(request.query.offset) || 0, 0);
        const status =
          typeof request.query.status === "string" &&
          ["pending", "active", "unsubscribed", "suppressed"].includes(
            request.query.status,
          )
            ? request.query.status
            : undefined;
        const search =
          typeof request.query.q === "string" ? request.query.q.trim() : "";

        const where: Record<string, unknown> = {};
        if (status) {
          where.status = status;
        }
        if (search) {
          where.email = { [Op.iLike]: `%${search}%` };
        }

        const { rows, count } = await Subscription.findAndCountAll({
          where,
          limit,
          offset,
          order: [["createdAt", "DESC"]],
        });

        const items = await Promise.all(
          rows.map(async (sub) => {
            const links = await SubscriptionCategory.findAll({
              where: { subscriptionId: sub.id },
              attributes: ["categoryId"],
            });
            const categoryIds = links.map((l) => l.categoryId);
            const categories = await Category.findAll({
              where: { id: categoryIds },
              attributes: ["id", "name", "slug"],
            });
            return {
              id: sub.id,
              email: sub.email,
              status: sub.status,
              lastSentAt: await ArticleAlertSent.max("createdAt", {
                where: { subscriptionId: sub.id },
              }),
              createdAt: sub.createdAt,
              updatedAt: sub.updatedAt,
              categories,
            };
          }),
        );

        response.status(200).json({
          data: items,
          meta: { total: count, limit, offset },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
