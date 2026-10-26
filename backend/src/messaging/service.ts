import "../models/index.js";
import {
  Op,
  type Includeable,
  type Transaction,
} from "sequelize";
import { recordAuditEvent } from "../auth/audit-service.js";
import { createOpaqueToken, hashToken } from "../auth/tokens.js";
import { normalizeEmail } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import { AdminUser } from "../models/admin-user.js";
import { ConversationMessage } from "../models/conversation-message.js";
import {
  GuestConversation,
  type ConversationStatus,
} from "../models/guest-conversation.js";

const ACCESS_TOKEN_TTL_MS = 90 * 24 * 60 * 60_000;
const DUPLICATE_WINDOW_MS = 5 * 60_000;

const senderAdminInclude: Includeable = {
  model: AdminUser,
  as: "senderAdmin",
  required: false,
  attributes: ["id", "displayName"],
};

export interface CreateConversationInput {
  subject: string;
  contactName: string;
  contactEmail: string;
  message: string;
}

export interface AdminConversationListQuery {
  status?: ConversationStatus;
  limit: number;
  offset: number;
}

export interface ConversationWriteOptions {
  actorId: string;
  requestId?: string;
}

function conversationNotFound(): ApiError {
  return new ApiError(
    404,
    "CONVERSATION_NOT_FOUND",
    "The requested conversation was not found.",
  );
}

function conversationClosed(): ApiError {
  return new ApiError(
    409,
    "CONVERSATION_CLOSED",
    "This conversation is closed. Reopen it before sending a reply.",
  );
}

function serializeSenderAdmin(message: ConversationMessage) {
  return message.senderAdmin
    ? {
        id: message.senderAdmin.id,
        displayName: message.senderAdmin.displayName,
      }
    : null;
}

export function serializeGuestMessage(message: ConversationMessage) {
  return {
    id: message.id,
    senderType: message.senderType,
    body: message.body,
    createdAt: message.createdAt,
  };
}

export function serializeAdminMessage(message: ConversationMessage) {
  return {
    ...serializeGuestMessage(message),
    senderAdmin: serializeSenderAdmin(message),
    readByAdminAt: message.readByAdminAt,
    readByGuestAt: message.readByGuestAt,
  };
}

export function serializeGuestConversation(
  conversation: GuestConversation,
  messages: ConversationMessage[],
) {
  return {
    id: conversation.id,
    subject: conversation.subject,
    status: conversation.status,
    tokenExpiresAt: conversation.tokenExpiresAt,
    lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    messages: messages.map(serializeGuestMessage),
  };
}

export function serializeAdminConversationSummary(
  conversation: GuestConversation,
  unreadCount: number,
) {
  return {
    id: conversation.id,
    subject: conversation.subject,
    contactName: conversation.contactName,
    contactEmail: conversation.contactEmail,
    status: conversation.status,
    unreadCount,
    assignedTo: conversation.assignedTo
      ? {
          id: conversation.assignedTo.id,
          displayName: conversation.assignedTo.displayName,
        }
      : null,
    lastMessageAt: conversation.lastMessageAt,
    tokenExpiresAt: conversation.tokenExpiresAt,
    closedAt: conversation.closedAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}

export function serializeAdminConversation(
  conversation: GuestConversation,
  messages: ConversationMessage[],
  unreadCount: number,
) {
  return {
    ...serializeAdminConversationSummary(conversation, unreadCount),
    messages: messages.map(serializeAdminMessage),
  };
}

async function findGuestConversation(
  id: string,
  rawAccessToken: string,
  transaction?: Transaction,
  lock = false,
): Promise<GuestConversation> {
  const conversation = await GuestConversation.findOne({
    where: {
      id,
      accessTokenHash: hashToken(rawAccessToken),
      tokenExpiresAt: { [Op.gt]: new Date() },
      tokenRevokedAt: null,
    },
    transaction,
    ...(lock ? { lock: transaction?.LOCK.UPDATE } : {}),
  });

  if (!conversation) {
    throw conversationNotFound();
  }

  return conversation;
}

export async function guestCanAccessConversation(
  id: string,
  rawAccessToken: string,
): Promise<boolean> {
  try {
    await findGuestConversation(id, rawAccessToken);
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return false;
    }

    throw error;
  }
}

export async function createGuestConversation(
  input: CreateConversationInput,
): Promise<{
  conversation: GuestConversation;
  initialMessage: ConversationMessage;
  accessToken: string;
}> {
  const contactEmail = normalizeEmail(input.contactEmail);
  const duplicateSince = new Date(Date.now() - DUPLICATE_WINDOW_MS);
  const duplicate = await GuestConversation.findOne({
    where: {
      contactEmail,
      subject: input.subject,
      createdAt: { [Op.gt]: duplicateSince },
    },
    include: [
      {
        model: ConversationMessage,
        as: "messages",
        required: true,
        where: {
          senderType: "guest",
          body: input.message,
        },
      },
    ],
  });

  if (duplicate) {
    throw new ApiError(
      409,
      "DUPLICATE_CONVERSATION",
      "This message was already submitted recently. Please wait before submitting it again.",
    );
  }

  const accessToken = createOpaqueToken();
  const now = new Date();
  const tokenExpiresAt = new Date(now.getTime() + ACCESS_TOKEN_TTL_MS);

  const result = await GuestConversation.sequelize!.transaction(
    async (transaction) => {
      const conversation = await GuestConversation.create(
        {
          accessTokenHash: hashToken(accessToken),
          subject: input.subject,
          contactName: input.contactName,
          contactEmail,
          status: "open",
          assignedToId: null,
          lastMessageAt: now,
          tokenExpiresAt,
          tokenRevokedAt: null,
          closedAt: null,
        },
        { transaction },
      );
      const initialMessage = await ConversationMessage.create(
        {
          conversationId: conversation.id,
          senderType: "guest",
          senderAdminId: null,
          body: input.message,
          readByAdminAt: null,
          readByGuestAt: now,
        },
        { transaction },
      );

      return { conversation, initialMessage };
    },
  );

  return { ...result, accessToken };
}

export async function getGuestConversation(
  id: string,
  rawAccessToken: string,
) {
  const conversation = await GuestConversation.findOne({
    where: {
      id,
      accessTokenHash: hashToken(rawAccessToken),
      tokenExpiresAt: { [Op.gt]: new Date() },
      tokenRevokedAt: null,
    },
    include: [
      {
        model: ConversationMessage,
        as: "messages",
        required: false,
      },
    ],
  });

  if (!conversation) {
    throw conversationNotFound();
  }

  const messages = [...(conversation.messages ?? [])].sort((left, right) => {
    const timeDifference =
      left.createdAt.getTime() - right.createdAt.getTime();

    return timeDifference !== 0
      ? timeDifference
      : left.id.localeCompare(right.id);
  });

  return serializeGuestConversation(conversation, messages);
}

export async function sendGuestMessage(
  id: string,
  rawAccessToken: string,
  body: string,
): Promise<{
  conversation: GuestConversation;
  message: ConversationMessage;
}> {
  return GuestConversation.sequelize!.transaction(async (transaction) => {
    const conversation = await findGuestConversation(
      id,
      rawAccessToken,
      transaction,
      true,
    );

    if (conversation.status === "closed") {
      throw conversationClosed();
    }

    const duplicateSince = new Date(Date.now() - DUPLICATE_WINDOW_MS);
    const duplicate = await ConversationMessage.findOne({
      where: {
        conversationId: conversation.id,
        senderType: "guest",
        body,
        createdAt: { [Op.gt]: duplicateSince },
      },
      transaction,
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "DUPLICATE_MESSAGE",
        "This message was already sent recently.",
      );
    }

    const now = new Date();
    const message = await ConversationMessage.create(
      {
        conversationId: conversation.id,
        senderType: "guest",
        senderAdminId: null,
        body,
        readByAdminAt: null,
        readByGuestAt: now,
      },
      { transaction },
    );

    await conversation.update(
      {
        status: "open",
        lastMessageAt: now,
      },
      { transaction },
    );

    return { conversation, message };
  });
}

export async function markGuestConversationRead(
  id: string,
  rawAccessToken: string,
): Promise<number> {
  return GuestConversation.sequelize!.transaction(async (transaction) => {
    const conversation = await findGuestConversation(
      id,
      rawAccessToken,
      transaction,
      true,
    );
    const [count] = await ConversationMessage.update(
      { readByGuestAt: new Date() },
      {
        where: {
          conversationId: conversation.id,
          senderType: "admin",
          readByGuestAt: null,
        },
        transaction,
      },
    );

    return count;
  });
}

export async function listAdminConversations(
  query: AdminConversationListQuery,
): Promise<{ conversations: GuestConversation[]; total: number }> {
  const { rows, count } = await GuestConversation.findAndCountAll({
    where: query.status ? { status: query.status } : undefined,
    include: [
      {
        model: AdminUser,
        as: "assignedTo",
        required: false,
        attributes: ["id", "displayName"],
      },
    ],
    order: [
      ["lastMessageAt", "DESC"],
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: query.limit,
    offset: query.offset,
  });

  return { conversations: rows, total: count };
}

export async function countUnreadMessagesByConversation(
  conversationIds: string[],
): Promise<Map<string, number>> {
  if (conversationIds.length === 0) {
    return new Map();
  }

  const counts = await ConversationMessage.findAll({
    attributes: [
      "conversationId",
      [
        ConversationMessage.sequelize!.fn(
          "COUNT",
          ConversationMessage.sequelize!.col("id"),
        ),
        "count",
      ],
    ],
    where: {
      conversationId: { [Op.in]: conversationIds },
      senderType: "guest",
      readByAdminAt: null,
    },
    group: ["conversationId"],
    raw: true,
  });

  return new Map(
    counts.map((row) => {
      const record = row as unknown as {
        conversationId: string;
        count: string | number;
      };

      return [record.conversationId, Number(record.count)];
    }),
  );
}

async function findAdminConversation(
  id: string,
  transaction?: Transaction,
  lock = false,
): Promise<GuestConversation> {
  const conversation = await GuestConversation.findByPk(id, {
    transaction,
    ...(lock ? { lock: transaction?.LOCK.UPDATE } : {}),
  });

  if (!conversation) {
    throw conversationNotFound();
  }

  return conversation;
}

export async function getAdminConversation(id: string) {
  const conversation = await GuestConversation.findByPk(id, {
    include: [
      {
        model: ConversationMessage,
        as: "messages",
        required: false,
        include: [senderAdminInclude],
      },
      {
        model: AdminUser,
        as: "assignedTo",
        required: false,
        attributes: ["id", "displayName"],
      },
    ],
  });

  if (!conversation) {
    throw conversationNotFound();
  }

  const messages = [...(conversation.messages ?? [])].sort((left, right) => {
    const timeDifference =
      left.createdAt.getTime() - right.createdAt.getTime();

    return timeDifference !== 0
      ? timeDifference
      : left.id.localeCompare(right.id);
  });
  const unreadCount = await ConversationMessage.count({
    where: {
      conversationId: conversation.id,
      senderType: "guest",
      readByAdminAt: null,
    },
  });

  return serializeAdminConversation(conversation, messages, unreadCount);
}

export async function markAdminConversationRead(
  id: string,
): Promise<{ readCount: number; unreadCount: number }> {
  return GuestConversation.sequelize!.transaction(async (transaction) => {
    const conversation = await findAdminConversation(
      id,
      transaction,
      true,
    );
    const [readCount] = await ConversationMessage.update(
      { readByAdminAt: new Date() },
      {
        where: {
          conversationId: conversation.id,
          senderType: "guest",
          readByAdminAt: null,
        },
        transaction,
      },
    );

    return { readCount, unreadCount: 0 };
  });
}

export async function replyToAdminConversation(
  id: string,
  body: string,
  options: ConversationWriteOptions,
): Promise<{
  conversation: GuestConversation;
  message: ConversationMessage;
}> {
  const result = await GuestConversation.sequelize!.transaction(async (transaction) => {
    const conversation = await findAdminConversation(
      id,
      transaction,
      true,
    );

    if (conversation.status === "closed") {
      throw conversationClosed();
    }

    const duplicateSince = new Date(Date.now() - DUPLICATE_WINDOW_MS);
    const duplicate = await ConversationMessage.findOne({
      where: {
        conversationId: conversation.id,
        senderType: "admin",
        senderAdminId: options.actorId,
        body,
        createdAt: { [Op.gt]: duplicateSince },
      },
      transaction,
    });

    if (duplicate) {
      throw new ApiError(
        409,
        "DUPLICATE_MESSAGE",
        "This reply was already sent recently.",
      );
    }

    const previousStatus = conversation.status;
    const now = new Date();
    const message = await ConversationMessage.create(
      {
        conversationId: conversation.id,
        senderType: "admin",
        senderAdminId: options.actorId,
        body,
        readByAdminAt: now,
        readByGuestAt: null,
      },
      { transaction },
    );

    await conversation.update(
      {
        status: "awaiting_response",
        assignedToId: conversation.assignedToId ?? options.actorId,
        lastMessageAt: now,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: options.actorId,
      action: "conversation.replied",
      entityType: "guest_conversation",
      entityId: conversation.id,
      metadata: {
        previousStatus,
        newStatus: "awaiting_response",
      },
      requestId: options.requestId,
      transaction,
    });

    return { conversation, message };
  });
  const message = await ConversationMessage.findByPk(result.message.id, {
    include: [senderAdminInclude],
  });

  return {
    conversation: result.conversation,
    message: message ?? result.message,
  };
}

export async function updateAdminConversationStatus(
  id: string,
  status: ConversationStatus,
  options: ConversationWriteOptions,
): Promise<GuestConversation> {
  return GuestConversation.sequelize!.transaction(async (transaction) => {
    const conversation = await findAdminConversation(
      id,
      transaction,
      true,
    );
    const previousStatus = conversation.status;
    const now = new Date();

    await conversation.update(
      {
        status,
        closedAt: status === "closed" ? now : null,
      },
      { transaction },
    );

    await recordAuditEvent({
      actorId: options.actorId,
      action: "conversation.status_changed",
      entityType: "guest_conversation",
      entityId: conversation.id,
      metadata: {
        previousStatus,
        newStatus: status,
      },
      requestId: options.requestId,
      transaction,
    });

    return conversation;
  });
}
