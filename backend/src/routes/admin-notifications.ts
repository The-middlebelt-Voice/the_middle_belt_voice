import { Router } from "express";
import { parseInput } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import { Notification } from "../models/notification.js";
import {
  countUnreadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  serializeNotification,
} from "../notifications/service.js";
import {
  notificationsRealtime,
} from "../notifications/realtime.js";
import {
  notificationIdParamsSchema,
  notificationListQuerySchema,
} from "../notifications/validation.js";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
} from "../middleware/auth.js";

export function createAdminNotificationsRouter(): Router {
  const router = Router();

  // All notification responses must not be cached.
  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  // All routes require a valid admin session.
  router.use(requireAuth);

  // ── List notifications ────────────────────────────────────────────────────

  router.get("/", async (request, response) => {
    const auth = getAuthContext(request);
    const query = parseInput(notificationListQuerySchema, request.query);

    const { notifications, total } = await listNotifications(auth.user.id, {
      limit: query.limit,
      offset: query.offset,
      unreadOnly: query.unread,
    });

    response.status(200).json({
      data: notifications.map(serializeNotification),
      meta: {
        total,
        limit: query.limit,
        offset: query.offset,
      },
    });
  });

  // ── Unread count ──────────────────────────────────────────────────────────

  router.get("/unread-count", async (request, response) => {
    const auth = getAuthContext(request);
    const count = await countUnreadNotifications(auth.user.id);

    response.status(200).json({ data: { count } });
  });

  // ── Mark all read ─────────────────────────────────────────────────────────

  router.post("/read-all", requireCsrf, async (request, response) => {
    const auth = getAuthContext(request);
    const updated = await markAllNotificationsRead(auth.user.id);

    if (updated > 0) {
      const unreadCount = 0;

      notificationsRealtime.publish({
        type: "count",
        recipientId: auth.user.id,
        unreadCount,
      });
    }

    response.status(200).json({ data: { count: updated } });
  });

  // ── Mark single notification read ─────────────────────────────────────────

  router.post("/:id/read", requireCsrf, async (request, response) => {
    const auth = getAuthContext(request);
    const params = parseInput(notificationIdParamsSchema, request.params);

    // Verify the notification exists and belongs to this user before attempting
    // the update, so we can return 404 for non-existent/unowned notifications.
    const notification = await Notification.findOne({
      where: { id: params.id, recipientId: auth.user.id },
      attributes: ["id", "readAt"],
    });

    if (!notification) {
      throw new ApiError(
        404,
        "NOTIFICATION_NOT_FOUND",
        "The requested notification was not found.",
      );
    }

    const wasUpdated = await markNotificationRead(params.id, auth.user.id);

    if (wasUpdated) {
      const unreadCount = await countUnreadNotifications(auth.user.id);

      notificationsRealtime.publish({
        type: "read",
        recipientId: auth.user.id,
        notificationId: params.id,
        unreadCount,
      });
    }

    // Idempotent — return 204 whether updated now or already read.
    response.status(204).end();
  });

  return router;
}
