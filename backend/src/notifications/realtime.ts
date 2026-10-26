import type { serializeNotification } from "./service.js";

// ─── Event types ──────────────────────────────────────────────────────────────

export const NOTIFICATION_EVENTS = {
  NEW: "notification:new",
  READ: "notification:read",
  COUNT: "notification:count",
} as const;

export type SerializedNotification = ReturnType<typeof serializeNotification>;

export interface NotificationNewEvent {
  type: "new";
  recipientId: string;
  notification: SerializedNotification;
  unreadCount: number;
}

export interface NotificationReadEvent {
  type: "read";
  recipientId: string;
  notificationId: string;
  unreadCount: number;
}

export interface NotificationCountEvent {
  type: "count";
  recipientId: string;
  unreadCount: number;
}

export type NotificationRealtimeEvent =
  | NotificationNewEvent
  | NotificationReadEvent
  | NotificationCountEvent;

type NotificationRealtimeListener = (
  event: NotificationRealtimeEvent,
) => void;

// ─── Event bus ────────────────────────────────────────────────────────────────

class NotificationsRealtime {
  private readonly listeners = new Set<NotificationRealtimeListener>();

  publish(event: NotificationRealtimeEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  subscribe(listener: NotificationRealtimeListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const notificationsRealtime = new NotificationsRealtime();

// ─── Room helpers ─────────────────────────────────────────────────────────────

/**
 * Returns the per-user Socket.IO room name for notifications.
 * Each staff member has an isolated room — the server assigns membership on
 * connect, so clients cannot subscribe themselves to other users' rooms.
 */
export function adminNotificationRoom(userId: string): string {
  return `admin:notifications:${userId}`;
}
