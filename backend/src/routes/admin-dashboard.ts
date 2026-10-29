import { Router } from "express";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import {
  getAuthContext,
  requireAuth,
  requirePermission,
} from "../middleware/auth.js";
import { Article } from "../models/article.js";
import { Category } from "../models/category.js";
import { MagazineEdition as Magazine } from "../models/magazine-edition.js";
import { Comment } from "../models/comment.js";
import { GuestConversation as Conversation } from "../models/guest-conversation.js";
import { MediaAsset } from "../models/media-asset.js";
import { EmailSubscription as Subscription } from "../models/email-subscription.js";
import { Notification } from "../models/notification.js";
import { Op } from "sequelize";
import { getDashboardActivity } from "../dashboard/activity.js";
import { getDashboardOperations } from "../dashboard/operations.js";

const activityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(30).default(12),
});

export function createAdminDashboardRouter(): Router {
  const router = Router();
  router.use(requireAuth);

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get(
    "/activity",
    async (request, response, next) => {
      try {
        const auth = getAuthContext(request);
        const query = parseInput(activityQuerySchema, request.query);
        const activity = await getDashboardActivity({
          limit: query.limit,
          permissions: auth.permissions,
        });

        response.status(200).json({ data: activity });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/operations",
    async (request, response, next) => {
      try {
        const auth = getAuthContext(request);
        const operations = await getDashboardOperations(auth.permissions);

        response.status(200).json({ data: operations });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/overview",
    requirePermission("content:manage"),
    async (_request, response, next) => {
      try {
        const [
          articlesTotal,
          articlesPublished,
          articlesDraft,
          articlesScheduled,
          categoriesTotal,
          magazinesTotal,
          commentsPending,
          conversationsOpen,
          mediaTotal,
          subscriptionsActive,
          notificationsUnread,
        ] = await Promise.all([
          Article.count(),
          Article.count({ where: { status: "published" } }),
          Article.count({ where: { status: { [Op.in]: ["draft", "review"] } } }),
          Article.count({ where: { status: "scheduled" } }),
          Category.count({ where: { isActive: true } }),
          Magazine.count(),
          Comment.count({ where: { status: "pending" } }).catch(() => 0),
          Conversation.count({ where: { status: "open" } }).catch(() => 0),
          MediaAsset.count().catch(() => 0),
          Subscription.count({ where: { status: "active" } }).catch(() => 0),
          Notification.count({ where: { readAt: null } }).catch(() => 0),
        ]);

        response.status(200).json({
          data: {
            articles: {
              total: articlesTotal,
              published: articlesPublished,
              drafts: articlesDraft,
              scheduled: articlesScheduled,
            },
            categories: { active: categoriesTotal },
            magazines: { total: magazinesTotal },
            comments: { pending: commentsPending },
            messages: { openConversations: conversationsOpen },
            media: { total: mediaTotal },
            subscriptions: { active: subscriptionsActive },
            notifications: { unread: notificationsUnread },
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
