import "../models/index.js";
import { Router } from "express";
import type { ContentRouterOptions } from "../content/router-options.js";
import { createAdminArticlesRouter } from "./admin-articles.js";
import { createAdminAuditRouter } from "./admin-audit.js";
import { createAdminCategoriesRouter } from "./admin-categories.js";
import { createAdminCommentsRouter } from "./admin-comments.js";
import { createAdminDashboardRouter } from "./admin-dashboard.js";
import { createAdminMagazinesRouter } from "./admin-magazines.js";
import { createAdminMediaRouter } from "./admin-media.js";
import { createAdminMessagesRouter } from "./admin-messages.js";
import { createAdminNotificationsRouter } from "./admin-notifications.js";
import { createAdminSubscriptionsRouter } from "./admin-subscriptions.js";
import { createAdminStaffRouter } from "./admin-staff.js";
import { createAdminInvitationsRouter } from "./admin-invitations.js";
import adminAnalyticsRouter from "./admin-analytics.js";
import {
  createAdminAuthRouter,
  type AdminAuthRouterOptions,
} from "./admin-auth.js";

export type AdminRouterOptions = AdminAuthRouterOptions & ContentRouterOptions;

export function createAdminRouter(
  options: AdminRouterOptions = {},
): Router {
  const router = Router();

  router.use("/auth", createAdminAuthRouter(options));
  router.use("/staff", createAdminStaffRouter(options));
  router.use("/invitations", createAdminInvitationsRouter(options));
  router.use("/audit-logs", createAdminAuditRouter());
  router.use("/dashboard", createAdminDashboardRouter());
  router.use("/categories", createAdminCategoriesRouter(options));
  router.use("/comments", createAdminCommentsRouter());
  router.use("/media", createAdminMediaRouter());
  router.use("/messages", createAdminMessagesRouter());
  router.use("/notifications", createAdminNotificationsRouter());
  router.use("/subscriptions", createAdminSubscriptionsRouter());
  router.use("/analytics", adminAnalyticsRouter);
  router.use("/articles", createAdminArticlesRouter(options));
  router.use("/magazines", createAdminMagazinesRouter(options));

  return router;
}
