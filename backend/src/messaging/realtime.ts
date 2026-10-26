import type { ConversationStatus } from "../models/guest-conversation.js";
import type { MessageSenderType } from "../models/conversation-message.js";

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

export interface RealtimeMessage {
  id: string;
  conversationId: string;
  senderType: MessageSenderType;
  body: string;
  createdAt: Date | string;
}

export interface ConversationMessageEvent {
  type: "message";
  conversationId: string;
  status: ConversationStatus;
  lastMessageAt: Date | string;
  message: RealtimeMessage;
}

export interface ConversationUpdatedEvent {
  type: "updated";
  conversationId: string;
  status: ConversationStatus;
  lastMessageAt: Date | string | null;
}

export interface ConversationReadEvent {
  type: "read";
  conversationId: string;
  reader: "guest" | "admin";
}

export type MessagingRealtimeEvent =
  | ConversationMessageEvent
  | ConversationUpdatedEvent
  | ConversationReadEvent;

type MessagingRealtimeListener = (event: MessagingRealtimeEvent) => void;

class MessagingRealtime {
  private readonly listeners = new Set<MessagingRealtimeListener>();

  publish(event: MessagingRealtimeEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  subscribe(listener: MessagingRealtimeListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const messagingRealtime = new MessagingRealtime();

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

export const ADMIN_MESSAGES_ROOM = "admin:messages";
