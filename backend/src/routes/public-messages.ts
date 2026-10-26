import { Router, type Request } from "express";
import { parseInput } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import {
  createGuestConversation,
  getGuestConversation,
  markGuestConversationRead,
  sendGuestMessage,
  serializeGuestMessage,
} from "../messaging/service.js";
import { messagingRealtime } from "../messaging/realtime.js";
import {
  conversationIdParamsSchema,
  createConversationSchema,
  guestMessageSchema,
} from "../messaging/validation.js";
import { requireJsonBody } from "../middleware/auth.js";
import {
  createConversationRateLimiter,
  createGuestMessageRateLimiter,
  type RateLimitStoreFactory,
} from "../middleware/rate-limit.js";
import {
  NOTIFICATION_TYPES,
  notifyStaffByPermission,
  countUnreadNotifications,
  serializeNotification,
} from "../notifications/service.js";
import {
  notificationsRealtime,
} from "../notifications/realtime.js";

const receivedMessage =
  "Your message was received. Keep this browser to continue the conversation.";

const acceptedMessage = "Your message was received.";

export interface PublicMessageRouterOptions {
  rateLimitStoreFactory?: RateLimitStoreFactory;
}

function readAccessToken(request: Request): string {
  const header = request.get("authorization")?.trim() ?? "";
  const match = /^Bearer ([A-Za-z0-9_-]{20,256})$/.exec(header);
  const token = match?.[1];

  if (!token) {
    throw new ApiError(
      401,
      "CONVERSATION_ACCESS_REQUIRED",
      "A valid conversation access credential is required.",
    );
  }

  return token;
}

export function createPublicMessageRouter(
  options: PublicMessageRouterOptions = {},
): Router {
  const router = Router();
  const conversationLimiter = createConversationRateLimiter(
    options.rateLimitStoreFactory,
  );
  const messageLimiter = createGuestMessageRateLimiter(
    options.rateLimitStoreFactory,
  );

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  router.post(
    "/",
    conversationLimiter,
    requireJsonBody,
    async (request, response) => {
      const input = parseInput(createConversationSchema, request.body);

      if (input.website.trim().length > 0) {
        response.status(202).json({
          data: {
            status: "received",
            message: acceptedMessage,
          },
        });
        return;
      }

      const result = await createGuestConversation({
        subject: input.subject,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
        message: input.message,
      });

      messagingRealtime.publish({
        type: "message",
        conversationId: result.conversation.id,
        status: result.conversation.status,
        lastMessageAt: result.conversation.lastMessageAt ?? new Date(),
        message: {
          ...serializeGuestMessage(result.initialMessage),
          conversationId: result.conversation.id,
        },
      });

      // Fan out notifications to all staff with messages:manage — fire and
      // forget so the guest response is not delayed.
      notifyStaffByPermission("messages:manage", {
        type: NOTIFICATION_TYPES.NEW_CONVERSATION,
        title: "New conversation",
        body: `A new conversation was started: ${result.conversation.subject}`,
        entityType: "conversation",
        entityId: result.conversation.id,
        baseDedupeKey: `new_conversation:${result.conversation.id}`,
      })
        .then(async (created) => {
          // Emit per-user realtime events for each staff member who received a
          // new notification. Best-effort — REST API is the source of truth.
          for (const { recipientId, notification } of created) {
            const unreadCount = await countUnreadNotifications(recipientId);

            notificationsRealtime.publish({
              type: "new",
              recipientId,
              notification: serializeNotification(notification),
              unreadCount,
            });
          }
        })
        .catch(() => {
          // Notification fan-out errors must not affect the guest response.
        });

      response.status(201).json({
        data: {
          id: result.conversation.id,
          accessToken: result.accessToken,
          subject: result.conversation.subject,
          status: result.conversation.status,
          tokenExpiresAt: result.conversation.tokenExpiresAt,
          lastMessageAt: result.conversation.lastMessageAt,
          createdAt: result.conversation.createdAt,
          message: receivedMessage,
        },
      });
    },
  );

  router.get("/:id", async (request, response) => {
    const params = parseInput(conversationIdParamsSchema, request.params);
    const conversation = await getGuestConversation(
      params.id,
      readAccessToken(request),
    );

    response.status(200).json({ data: conversation });
  });

  router.post(
    "/:id/messages",
    messageLimiter,
    requireJsonBody,
    async (request, response) => {
      const params = parseInput(conversationIdParamsSchema, request.params);
      const input = parseInput(guestMessageSchema, request.body);

      if (input.website.trim().length > 0) {
        response.status(202).json({
          data: {
            status: "received",
            message: acceptedMessage,
          },
        });
        return;
      }

      const result = await sendGuestMessage(
        params.id,
        readAccessToken(request),
        input.body,
      );

      messagingRealtime.publish({
        type: "message",
        conversationId: result.conversation.id,
        status: result.conversation.status,
        lastMessageAt: result.conversation.lastMessageAt ?? new Date(),
        message: {
          ...serializeGuestMessage(result.message),
          conversationId: result.conversation.id,
        },
      });

      // Notify staff with messages:manage about the new guest reply. Deduped
      // per conversation per hour so a burst of messages produces one notification.
      notifyStaffByPermission("messages:manage", {
        type: NOTIFICATION_TYPES.NEW_GUEST_MESSAGE,
        title: "New reply from guest",
        body: "A guest sent a new message in an existing conversation.",
        entityType: "conversation",
        entityId: result.conversation.id,
        baseDedupeKey: `new_guest_message:${result.conversation.id}`,
      })
        .then(async (created) => {
          for (const { recipientId, notification } of created) {
            const unreadCount = await countUnreadNotifications(recipientId);

            notificationsRealtime.publish({
              type: "new",
              recipientId,
              notification: serializeNotification(notification),
              unreadCount,
            });
          }
        })
        .catch(() => {
          // Best-effort — do not affect the guest response.
        });

      response.status(201).json({
        data: {
          message: serializeGuestMessage(result.message),
          status: result.conversation.status,
        },
      });
    },
  );

  router.post(
    "/:id/read",
    messageLimiter,
    async (request, response) => {
      const params = parseInput(conversationIdParamsSchema, request.params);
      const readCount = await markGuestConversationRead(
        params.id,
        readAccessToken(request),
      );

      if (readCount > 0) {
        messagingRealtime.publish({
          type: "read",
          conversationId: params.id,
          reader: "guest",
        });
      }

      response.status(204).end();
    },
  );

  return router;
}
