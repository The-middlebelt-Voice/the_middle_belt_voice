import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { z } from "zod";
import { findSessionByToken } from "../auth/admin-auth-service.js";
import { SESSION_COOKIE_NAME } from "../auth/cookies.js";
import { getPermissionsForRole } from "../auth/permissions.js";
import { env, resolveCorsOrigins } from "../config/env.js";
import {
  NOTIFICATION_EVENTS,
  adminNotificationRoom,
  notificationsRealtime,
} from "../notifications/realtime.js";
import { guestCanAccessConversation } from "./service.js";
import {
  ADMIN_MESSAGES_ROOM,
  MESSAGING_EVENTS,
  conversationRoom,
  messagingRealtime,
} from "./realtime.js";

const subscribeSchema = z
  .object({
    conversationId: z.uuid(),
    accessToken: z.string().min(20).max(256).optional(),
  })
  .strict();

const unsubscribeSchema = z
  .object({
    conversationId: z.uuid(),
  })
  .strict();

type SubscriptionAck = (result: {
  ok: boolean;
  error?: { code: string; message: string };
}) => void;

interface AdminSocketIdentity {
  userId: string;
  canManageMessages: boolean;
}

const adminSockets = new WeakMap<Socket, AdminSocketIdentity>();

function readCookie(cookieHeader: string | undefined, name: string) {
  if (!cookieHeader) {
    return undefined;
  }

  for (const entry of cookieHeader.split(";")) {
    const separator = entry.indexOf("=");

    if (separator < 0) {
      continue;
    }

    const key = entry.slice(0, separator).trim();

    if (key !== name) {
      continue;
    }

    const rawValue = entry.slice(separator + 1).trim();

    try {
      return decodeURIComponent(rawValue);
    } catch {
      return undefined;
    }
  }

  return undefined;
}

async function findSocketAdmin(
  cookieHeader: string | undefined,
): Promise<AdminSocketIdentity | null> {
  const rawSessionToken = readCookie(cookieHeader, SESSION_COOKIE_NAME);

  if (
    !rawSessionToken ||
    rawSessionToken.length < 20 ||
    rawSessionToken.length > 256
  ) {
    return null;
  }

  try {
    const session = await findSessionByToken(rawSessionToken);

    if (!session?.adminUser?.role) {
      return null;
    }

    return {
      userId: session.adminUser.id,
      canManageMessages: getPermissionsForRole(
        session.adminUser.role.name,
      ).includes("messages:manage"),
    };
  } catch {
    return null;
  }
}

function subscriptionError(socket: Socket, message: string) {
  socket.emit(MESSAGING_EVENTS.ERROR, {
    code: "CONVERSATION_ACCESS_DENIED",
    message,
  });
}

export function attachMessagingSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: resolveCorsOrigins(env),
      credentials: true,
      methods: ["GET", "POST"],
    },
    maxHttpBufferSize: 64 * 1024,
    serveClient: false,
  });

  io.use(async (socket, next) => {
    const admin = await findSocketAdmin(socket.handshake.headers.cookie);

    if (admin) {
      adminSockets.set(socket, admin);
    }

    next();
  });

  io.on("connection", (socket) => {
    const admin = adminSockets.get(socket);

    if (admin?.canManageMessages) {
      socket.join(ADMIN_MESSAGES_ROOM);
    }

    // Every authenticated staff member joins their personal notification room
    // regardless of which specific permissions they hold.
    if (admin) {
      socket.join(adminNotificationRoom(admin.userId));
    }

    socket.on(
      MESSAGING_EVENTS.SUBSCRIBE,
      async (payload: unknown, ack?: SubscriptionAck) => {
        const parsed = subscribeSchema.safeParse(payload);

        if (!parsed.success) {
          subscriptionError(socket, "The conversation request is invalid.");
          ack?.({
            ok: false,
            error: {
              code: "INVALID_REQUEST",
              message: "The conversation request is invalid.",
            },
          });
          return;
        }

        const { conversationId, accessToken } = parsed.data;
        const socketAdmin = adminSockets.get(socket);
        let allowed = Boolean(socketAdmin?.canManageMessages);

        if (!allowed && accessToken) {
          allowed = await guestCanAccessConversation(
            conversationId,
            accessToken,
          );
        }

        if (!allowed) {
          subscriptionError(socket, "Conversation access was denied.");
          ack?.({
            ok: false,
            error: {
              code: "CONVERSATION_ACCESS_DENIED",
              message: "Conversation access was denied.",
            },
          });
          return;
        }

        await socket.join(conversationRoom(conversationId));
        socket.emit(MESSAGING_EVENTS.SUBSCRIBED, { conversationId });
        ack?.({ ok: true });
      },
    );

    socket.on(
      MESSAGING_EVENTS.UNSUBSCRIBE,
      async (payload: unknown, ack?: SubscriptionAck) => {
        const parsed = unsubscribeSchema.safeParse(payload);

        if (!parsed.success) {
          ack?.({
            ok: false,
            error: {
              code: "INVALID_REQUEST",
              message: "The conversation request is invalid.",
            },
          });
          return;
        }

        await socket.leave(conversationRoom(parsed.data.conversationId));
        ack?.({ ok: true });
      },
    );
  });

  const unsubscribeRealtime = messagingRealtime.subscribe((event) => {
    if (event.type === "message") {
      const payload = {
        conversationId: event.conversationId,
        status: event.status,
        lastMessageAt: event.lastMessageAt,
        message: event.message,
      };

      io.to(conversationRoom(event.conversationId)).emit(
        MESSAGING_EVENTS.MESSAGE,
        payload,
      );
      io.to(ADMIN_MESSAGES_ROOM).emit(MESSAGING_EVENTS.INBOX, {
        conversationId: event.conversationId,
        status: event.status,
        lastMessageAt: event.lastMessageAt,
      });
      io.to(ADMIN_MESSAGES_ROOM).emit(MESSAGING_EVENTS.UPDATED, payload);
      return;
    }

    if (event.type === "updated") {
      const payload = {
        conversationId: event.conversationId,
        status: event.status,
        lastMessageAt: event.lastMessageAt,
      };

      io.to(conversationRoom(event.conversationId)).emit(
        MESSAGING_EVENTS.UPDATED,
        payload,
      );
      io.to(ADMIN_MESSAGES_ROOM).emit(MESSAGING_EVENTS.INBOX, payload);
      io.to(ADMIN_MESSAGES_ROOM).emit(
        MESSAGING_EVENTS.UPDATED,
        payload,
      );
      return;
    }

    io.to(conversationRoom(event.conversationId)).emit(
      MESSAGING_EVENTS.READ,
      {
        conversationId: event.conversationId,
        reader: event.reader,
      },
    );
  });

  const unsubscribeNotifications = notificationsRealtime.subscribe((event) => {
    const room = adminNotificationRoom(event.recipientId);

    if (event.type === "new") {
      io.to(room).emit(NOTIFICATION_EVENTS.NEW, {
        notification: event.notification,
        unreadCount: event.unreadCount,
      });
      io.to(room).emit(NOTIFICATION_EVENTS.COUNT, {
        unreadCount: event.unreadCount,
      });
      return;
    }

    if (event.type === "read") {
      io.to(room).emit(NOTIFICATION_EVENTS.READ, {
        notificationId: event.notificationId,
        unreadCount: event.unreadCount,
      });
      io.to(room).emit(NOTIFICATION_EVENTS.COUNT, {
        unreadCount: event.unreadCount,
      });
      return;
    }

    // count-only event
    io.to(room).emit(NOTIFICATION_EVENTS.COUNT, {
      unreadCount: event.unreadCount,
    });
  });

  return {
    io,
    async close(): Promise<void> {
      unsubscribeRealtime();
      unsubscribeNotifications();
      io.disconnectSockets(true);
      await new Promise<void>((resolve) => {
        io.close(() => resolve());
      });

      if (httpServer.listening) {
        await new Promise<void>((resolve, reject) => {
          httpServer.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        });
      }
    },
  };
}
