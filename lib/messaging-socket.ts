import { io, type Socket } from "socket.io-client";
import { ABSOLUTE_PUBLIC_API_BASE } from "@/lib/api-url";
import type { ConversationStatus } from "@/lib/reader-api";

export const MESSAGING_EVENTS = {
  SUBSCRIBE: "conversation:subscribe",
  UNSUBSCRIBE: "conversation:unsubscribe",
  SUBSCRIBED: "conversation:subscribed",
  MESSAGE: "conversation:message",
  UPDATED: "conversation:updated",
  READ: "conversation:read",
  INBOX: "conversation:inbox",
  ERROR: "conversation:error",
} as const;

export const NOTIFICATION_EVENTS = {
  NEW: "notification:new",
  READ: "notification:read",
  COUNT: "notification:count",
} as const;

export interface RealtimeConversationMessage {
  id: string;
  conversationId: string;
  senderType: "guest" | "admin";
  body: string;
  createdAt: string;
}

export interface ConversationMessagePayload {
  conversationId: string;
  status: ConversationStatus;
  lastMessageAt: string;
  message: RealtimeConversationMessage;
}

export interface ConversationUpdatedPayload {
  conversationId: string;
  status: ConversationStatus;
  lastMessageAt: string | null;
}

export interface ConversationErrorPayload {
  code: string;
  message: string;
}

export interface NotificationPayload {
  id: string;
  type: string;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationNewEventPayload {
  notification: NotificationPayload;
  unreadCount: number;
}

export interface NotificationReadEventPayload {
  notificationId: string;
  unreadCount: number;
}

export interface NotificationCountEventPayload {
  unreadCount: number;
}

function socketBaseUrl(): string {
  return new URL(ABSOLUTE_PUBLIC_API_BASE, "http://localhost:4000").origin;
}

export function createMessagingSocket(): Socket {
  return io(socketBaseUrl(), {
    autoConnect: false,
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelayMax: 10_000,
    transports: ["websocket", "polling"],
  });
}
