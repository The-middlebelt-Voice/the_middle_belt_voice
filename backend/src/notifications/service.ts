import "../models/index.js";
import { Op } from "sequelize";
import { AdminUser } from "../models/admin-user.js";
import { Notification } from "../models/notification.js";
import { Role } from "../models/role.js";
import { getPermissionsForRole, type Permission } from "../auth/permissions.js";

// ─── Notification type constants ──────────────────────────────────────────────

export const NOTIFICATION_TYPES = {
  NEW_CONVERSATION: "new_conversation",
  NEW_GUEST_MESSAGE: "new_guest_message",
  NEW_COMMENT: "new_comment",
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

// ─── Input types ──────────────────────────────────────────────────────────────

export interface CreateNotificationInput {
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  entityType?: string | null;
  entityId?: string | null;
  dedupeKey?: string | null;
}

export interface ListNotificationsOptions {
  limit: number;
  offset: number;
  unreadOnly?: boolean;
}

// ─── Serialization ────────────────────────────────────────────────────────────

export function serializeNotification(notification: Notification) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    entityType: notification.entityType ?? null,
    entityId: notification.entityId ?? null,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
    updatedAt: notification.updatedAt.toISOString(),
  };
}

// ─── Core service functions ───────────────────────────────────────────────────

/**
 * Creates a notification, skipping silently if a duplicate dedupeKey exists
 * for the same recipient (ON CONFLICT DO NOTHING semantics).
 * Returns the created notification, or null if it was a duplicate.
 */
export async function createNotification(
  input: CreateNotificationInput,
): Promise<Notification | null> {
  // ignoreDuplicates uses ON CONFLICT DO NOTHING. In Sequelize 6 with
  // PostgreSQL, the return value is the model instance on insert or the
  // same instance with an unpersisted state on conflict. We use a try/catch
  // approach with upsert to get a reliable result.
  //
  // However, the simplest safe approach: attempt a plain create and catch
  // the UniqueConstraintError from the database-level unique index on
  // (recipient_id, dedupe_key).  When dedupeKey is null, duplicates are
  // always allowed by the partial unique constraint.
  const { UniqueConstraintError } = await import("sequelize");

  try {
    const notification = await Notification.create({
      recipientId: input.recipientId,
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data ?? {},
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      dedupeKey: input.dedupeKey ?? null,
      readAt: null,
    });

    return notification;
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return null;
    }

    throw error;
  }
}

/**
 * Lists notifications for a recipient, newest-first, with optional unread
 * filter and offset-based pagination.
 */
export async function listNotifications(
  recipientId: string,
  options: ListNotificationsOptions,
): Promise<{ notifications: Notification[]; total: number }> {
  const where: Record<string, unknown> = { recipientId };

  if (options.unreadOnly) {
    where["readAt"] = null;
  }

  const { rows, count } = await Notification.findAndCountAll({
    where,
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: options.limit,
    offset: options.offset,
  });

  return { notifications: rows, total: count };
}

/**
 * Returns the number of unread notifications for a recipient.
 */
export async function countUnreadNotifications(
  recipientId: string,
): Promise<number> {
  return Notification.count({
    where: { recipientId, readAt: null },
  });
}

/**
 * Marks a single notification as read. Scoped to the owning recipient.
 * Idempotent — no-op if already read.
 * Returns true if the notification was found and updated.
 */
export async function markNotificationRead(
  id: string,
  recipientId: string,
): Promise<boolean> {
  const [count] = await Notification.update(
    { readAt: new Date() },
    {
      where: {
        id,
        recipientId,
        readAt: null,
      },
    },
  );

  return count > 0;
}

/**
 * Marks all unread notifications as read for a recipient.
 * Returns the number of rows updated.
 */
export async function markAllNotificationsRead(
  recipientId: string,
): Promise<number> {
  const [count] = await Notification.update(
    { readAt: new Date() },
    {
      where: {
        recipientId,
        readAt: { [Op.is]: null as unknown as null },
      },
    },
  );

  return count;
}

// ─── Recipient helpers ────────────────────────────────────────────────────────

/**
 * Returns all active admin user IDs who hold a given permission through their
 * role. Used to fan-out notifications to all eligible staff.
 */
export async function findAdminIdsByPermission(
  permission: Permission,
): Promise<string[]> {
  const users = await AdminUser.findAll({
    where: { isActive: true },
    include: [
      {
        model: Role,
        as: "role",
        required: true,
      },
    ],
    attributes: ["id"],
  });

  return users
    .filter(
      (user) =>
        user.role && getPermissionsForRole(user.role.name).includes(permission),
    )
    .map((user) => user.id);
}

/**
 * Creates notifications for all staff with a given permission, using a shared
 * dedupeKey to prevent duplicate notifications within a fan-out.
 *
 * The dedupeKey includes the hour bucket so that a new wave of the same type
 * on the same entity in the next hour produces a fresh notification.
 * Returns the created notifications (non-null ones) and their recipient IDs.
 */
export async function notifyStaffByPermission(
  permission: Permission,
  input: Omit<CreateNotificationInput, "recipientId" | "dedupeKey"> & {
    /** Base key — will be suffixed with the hour bucket and recipientId. */
    baseDedupeKey?: string;
  },
): Promise<Array<{ recipientId: string; notification: Notification }>> {
  const recipientIds = await findAdminIdsByPermission(permission);

  if (recipientIds.length === 0) {
    return [];
  }

  // Hour bucket prevents repeated notifications for the same entity within an
  // hour while still allowing a fresh notification in subsequent hours.
  const hourBucket = Math.floor(Date.now() / (60 * 60_000));

  const results = await Promise.all(
    recipientIds.map(async (recipientId) => {
      const dedupeKey = input.baseDedupeKey
        ? `${input.baseDedupeKey}:${hourBucket}:${recipientId}`
        : null;

      const notification = await createNotification({
        ...input,
        recipientId,
        dedupeKey,
      });

      return { recipientId, notification };
    }),
  );

  return results.filter(
    (r): r is { recipientId: string; notification: Notification } =>
      r.notification !== null,
  );
}

/**
 * Returns all active admin user IDs regardless of role or permissions.
 * Used when a notification is relevant to every member of the team.
 */
export async function findAllActiveAdminIds(): Promise<string[]> {
  const users = await AdminUser.findAll({
    where: { isActive: true },
    attributes: ["id"],
  });

  return users.map((user) => user.id);
}

/**
 * Creates notifications for every active admin user, using a shared dedupeKey
 * to prevent duplicate notifications within an hourly window.
 */
export async function notifyAllActiveAdmins(
  input: Omit<CreateNotificationInput, "recipientId" | "dedupeKey"> & {
    baseDedupeKey?: string;
  },
): Promise<Array<{ recipientId: string; notification: Notification }>> {
  const recipientIds = await findAllActiveAdminIds();

  if (recipientIds.length === 0) {
    return [];
  }

  const hourBucket = Math.floor(Date.now() / (60 * 60_000));

  const results = await Promise.all(
    recipientIds.map(async (recipientId) => {
      const dedupeKey = input.baseDedupeKey
        ? `${input.baseDedupeKey}:${hourBucket}:${recipientId}`
        : null;

      const notification = await createNotification({
        ...input,
        recipientId,
        dedupeKey,
      });

      return { recipientId, notification };
    }),
  );

  return results.filter(
    (r): r is { recipientId: string; notification: Notification } =>
      r.notification !== null,
  );
}
