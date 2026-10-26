import { Router, type Request } from "express";
import { parseInput } from "../auth/validation.js";
import {
  countUnreadMessagesByConversation,
  getAdminConversation,
  listAdminConversations,
  markAdminConversationRead,
  replyToAdminConversation,
  serializeAdminConversationSummary,
  serializeAdminMessage,
  serializeGuestMessage,
  updateAdminConversationStatus,
} from "../messaging/service.js";
import { messagingRealtime } from "../messaging/realtime.js";
import {
  adminConversationListQuerySchema,
  adminReplySchema,
  conversationIdParamsSchema,
  conversationStatusSchema,
} from "../messaging/validation.js";
import {
  getAuthContext,
  requireAuth,
  requireCsrf,
  requireJsonBody,
  requirePermission,
} from "../middleware/auth.js";

function writeOptions(request: Request) {
  const auth = getAuthContext(request);

  return {
    actorId: auth.user.id,
    requestId: String(request.id),
  };
}

export function createAdminMessagesRouter(): Router {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });

  router.use(requireAuth, requirePermission("messages:manage"));

  router.get("/", async (request, response) => {
    const query = parseInput(
      adminConversationListQuerySchema,
      request.query,
    );
    const { conversations, total } = await listAdminConversations(query);
    const unreadCounts = await countUnreadMessagesByConversation(
      conversations.map((conversation) => conversation.id),
    );

    response.status(200).json({
      data: conversations.map((conversation) =>
        serializeAdminConversationSummary(
          conversation,
          unreadCounts.get(conversation.id) ?? 0,
        ),
      ),
      meta: {
        total,
        limit: query.limit,
        offset: query.offset,
      },
    });
  });

  router.get("/:id", async (request, response) => {
    const params = parseInput(conversationIdParamsSchema, request.params);
    const conversation = await getAdminConversation(params.id);

    response.status(200).json({ data: conversation });
  });

  router.post(
    "/:id/read",
    requireCsrf,
    async (request, response) => {
      const params = parseInput(conversationIdParamsSchema, request.params);
      const result = await markAdminConversationRead(params.id);

      if (result.readCount > 0) {
        messagingRealtime.publish({
          type: "read",
          conversationId: params.id,
          reader: "admin",
        });
      }

      response.status(204).end();
    },
  );

  router.post(
    "/:id/messages",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(conversationIdParamsSchema, request.params);
      const input = parseInput(adminReplySchema, request.body);
      const result = await replyToAdminConversation(
        params.id,
        input.body,
        writeOptions(request),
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

      response.status(201).json({
        data: {
          message: serializeAdminMessage(result.message),
          status: result.conversation.status,
          lastMessageAt: result.conversation.lastMessageAt,
        },
      });
    },
  );

  router.patch(
    "/:id",
    requireJsonBody,
    requireCsrf,
    async (request, response) => {
      const params = parseInput(conversationIdParamsSchema, request.params);
      const input = parseInput(conversationStatusSchema, request.body);
      const conversation = await updateAdminConversationStatus(
        params.id,
        input.status,
        writeOptions(request),
      );

      messagingRealtime.publish({
        type: "updated",
        conversationId: conversation.id,
        status: conversation.status,
        lastMessageAt: conversation.lastMessageAt,
      });

      response.status(200).json({
        data: {
          id: conversation.id,
          status: conversation.status,
          lastMessageAt: conversation.lastMessageAt,
          closedAt: conversation.closedAt,
          updatedAt: conversation.updatedAt,
        },
      });
    },
  );

  return router;
}
