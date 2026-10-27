import { Router } from "express";
import { requirePermission } from "../auth/middleware.js";
import { Article } from "../models/article.js";
import { Category } from "../models/category.js";
import { Magazine } from "../models/magazine.js";
import { Comment } from "../models/comment.js";
import { Conversation } from "../models/conversation.js";
import { MediaAsset } from "../models/media-asset.js";
import { Subscription } from "../models/subscription.js";
import { Notification } from "../models/notification.js";
import { Op } from "sequelize";

export function createAdminDashboardRouter(): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.get(
    "/overview",
    requirePermission("articles:read"),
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
