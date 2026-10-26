import { randomUUID } from "node:crypto";
import { createServer, type Server as HttpServer } from "node:http";
import type { Express } from "express";
import type { Sequelize } from "sequelize";
import { io as createSocketClient, type Socket } from "socket.io-client";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { MESSAGING_EVENTS } from "../src/messaging/realtime.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const testPassword = "CorrectHorseBattery1";

if (testDatabaseUrl) {
  const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");

  if (!databaseName.toLowerCase().includes("test")) {
    throw new Error(
      "TEST_DATABASE_URL must point to a database whose name contains 'test'",
    );
  }
}

const describeMessages = testDatabaseUrl ? describe : describe.skip;

interface LoginResult {
  agent: ReturnType<typeof request.agent>;
  csrf: string;
  sessionCookie?: string;
}

function readCookie(
  response: request.Response,
  name: string,
): string | undefined {
  const cookies = response.headers["set-cookie"] as unknown;

  if (!Array.isArray(cookies)) {
    return undefined;
  }

  for (const cookie of cookies) {
    const value = String(cookie);

    if (value.startsWith(`${name}=`)) {
      return value.split(";")[0];
    }
  }

  return undefined;
}

function bearer(token: string): string {
  return `Bearer ${token}`;
}

function conversationInput(overrides: Record<string, unknown> = {}) {
  const suffix = randomUUID().slice(0, 8);

  return {
    subject: `Reader enquiry ${suffix}`,
    contactName: "Reader Test",
    contactEmail: `reader-${suffix}@example.test`,
    message: `A private reader message ${suffix}.`,
    ...overrides,
  };
}

function waitForSocketEvent<T>(
  socket: Socket,
  event: string,
  timeoutMs = 3_000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for socket event ${event}`));
    }, timeoutMs);
    const handler = (payload: T) => {
      clearTimeout(timeout);
      resolve(payload);
    };

    socket.once(event, handler);
  });
}

function waitForConnection(socket: Socket, timeoutMs = 3_000): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleError);
      reject(new Error("Timed out waiting for socket connection"));
    }, timeoutMs);
    const handleConnect = () => {
      clearTimeout(timeout);
      socket.off("connect_error", handleError);
      resolve();
    };
    const handleError = (error: Error) => {
      clearTimeout(timeout);
      socket.off("connect", handleConnect);
      reject(error);
    };

    socket.once("connect", handleConnect);
    socket.once("connect_error", handleError);
    socket.connect();
  });
}

function emitWithAck<T>(
  socket: Socket,
  event: string,
  payload: unknown,
  timeoutMs = 3_000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out waiting for acknowledgement ${event}`));
    }, timeoutMs);

    socket.emit(event, payload, (result: T) => {
      clearTimeout(timeout);
      resolve(result);
    });
  });
}

describeMessages("guest-to-admin messaging", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let createApp: typeof import("../src/app.js").createApp;
  let attachMessagingSocket: typeof import("../src/messaging/socket.js").attachMessagingSocket;
  let GuestConversationModel: typeof import("../src/models/guest-conversation.js").GuestConversation;
  let ConversationMessageModel: typeof import("../src/models/conversation-message.js").ConversationMessage;
  let AuditLogModel: typeof import("../src/models/audit-log.js").AuditLog;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let hashPassword: (password: string) => Promise<string>;
  let hashToken: (token: string) => string;
  let editorLogin: LoginResult;
  let moderatorLogin: LoginResult;
  let openSockets: Socket[] = [];
  let openServers: Array<{
    httpServer: HttpServer;
    close: () => Promise<void>;
  }> = [];

  async function login(email: string): Promise<LoginResult> {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/admin/auth/login")
      .send({ email, password: testPassword });

    expect(response.status).toBe(200);

    return {
      agent,
      csrf: response.body.data.csrfToken as string,
      sessionCookie: readCookie(response, "mbv_admin_session"),
    };
  }

  async function createStaff(roleName: string, displayName: string) {
    const role = await RoleModel.findOne({ where: { name: roleName } });

    if (!role) {
      throw new Error(`Role ${roleName} was not seeded`);
    }

    return AdminUserModel.create({
      email: `${roleName}-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName,
      roleId: role.id,
      isActive: true,
      lastLoginAt: null,
    });
  }

  async function createConversation(
    overrides: Record<string, unknown> = {},
  ): Promise<{
    response: request.Response;
    token: string;
    id: string;
    input: ReturnType<typeof conversationInput>;
  }> {
    const input = conversationInput(overrides);
    const response = await request(app).post("/api/messages").send(input);

    return {
      response,
      token: response.body.data?.accessToken as string,
      id: response.body.data?.id as string,
      input,
    };
  }

  async function startMessagingServer() {
    const httpServer = createServer(app);
    const socketServer = attachMessagingSocket(httpServer);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", resolve);
    });

    const address = httpServer.address();

    if (!address || typeof address === "string") {
      throw new Error("Test server did not expose a TCP port");
    }

    openServers.push({
      httpServer,
      close: socketServer.close,
    });

    return `http://127.0.0.1:${address.port}`;
  }

  function socketFor(url: string, sessionCookie?: string): Socket {
    const socket = createSocketClient(url, {
      transports: ["websocket"],
      reconnection: false,
      forceNew: true,
      extraHeaders: {
        Origin: "http://localhost:3000",
        ...(sessionCookie ? { Cookie: sessionCookie } : {}),
      },
    });

    openSockets.push(socket);
    return socket;
  }

  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }

    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.DATABASE_SSL = "false";
    delete process.env.DATABASE_SSL_CA;
    process.env.CORS_ORIGINS = "http://localhost:3000";
    process.env.AUTH_COOKIE_SAMESITE = "lax";
    process.env.CONTENT_PUBLISH_INTERVAL_MS = "0";
    delete process.env.CONTENT_REVALIDATION_URL;
    delete process.env.CONTENT_REVALIDATION_SECRET;

    const databaseModule = await import("../src/database/sequelize.js");
    const migratorModule = await import("../src/database/migrator.js");
    const appModule = await import("../src/app.js");
    const socketModule = await import("../src/messaging/socket.js");
    const passwordModule = await import("../src/auth/password.js");
    const tokenModule = await import("../src/auth/tokens.js");
    const modelsModule = await import("../src/models/index.js");

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    createApp = appModule.createApp;
    attachMessagingSocket = socketModule.attachMessagingSocket;
    GuestConversationModel = modelsModule.GuestConversation;
    ConversationMessageModel = modelsModule.ConversationMessage;
    AuditLogModel = modelsModule.AuditLog;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    hashPassword = passwordModule.hashPassword;
    hashToken = tokenModule.hashToken;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    await createStaff("editor", "Messaging Editor");
    await createStaff("moderator", "Messaging Moderator");
  }, 60_000);

  beforeEach(async () => {
    if (!sequelize) {
      return;
    }

    for (const socket of openSockets) {
      socket.disconnect();
    }
    openSockets = [];

    for (const server of openServers) {
      await server.close();
    }
    openServers = [];

    await ConversationMessageModel.destroy({ where: {} });
    await GuestConversationModel.destroy({ where: {} });
    app = createApp({ contentRevalidator: async () => {} });
    editorLogin = await login(
      (
        await AdminUserModel.findOne({
          where: { displayName: "Messaging Editor" },
        })
      )!.email,
    );
    moderatorLogin = await login(
      (
        await AdminUserModel.findOne({
          where: { displayName: "Messaging Moderator" },
        })
      )!.email,
    );
  });

  afterAll(async () => {
    if (!sequelize) {
      return;
    }

    for (const socket of openSockets) {
      socket.disconnect();
    }

    for (const server of openServers) {
      await server.close();
    }

    const { createMigrator } = await import(
      "../src/database/migrator.js"
    );
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  it("persists private conversations and requires the correct access token", async () => {
    const { response, token, id, input } = await createConversation();

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id,
      subject: input.subject,
      status: "open",
    });
    expect(token).toBeTruthy();
    expect(JSON.stringify(response.body)).not.toContain("accessTokenHash");

    const stored = await GuestConversationModel.findByPk(id);

    expect(stored).not.toBeNull();
    expect(stored?.accessTokenHash).toBe(hashToken(token));
    expect(stored?.accessTokenHash).not.toBe(token);
    expect(stored?.contactEmail).toBe(input.contactEmail.toLowerCase());

    const firstRead = await request(app)
      .get(`/api/messages/${id}`)
      .set("Authorization", bearer(token));
    expect(firstRead.status).toBe(200);
    expect(firstRead.body.data.messages).toHaveLength(1);
    expect(firstRead.body.data.messages[0].body).toBe(input.message);
    expect(firstRead.body.data.messages[0].senderType).toBe("guest");

    const refreshed = await request(app)
      .get(`/api/messages/${id}`)
      .set("Authorization", bearer(token));
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.messages).toHaveLength(1);

    const missingCredential = await request(app).get(
      `/api/messages/${id}`,
    );
    expect(missingCredential.status).toBe(401);

    const wrongCredential = await request(app)
      .get(`/api/messages/${id}`)
      .set("Authorization", bearer("x".repeat(43)));
    expect(wrongCredential.status).toBe(404);
    expect(wrongCredential.body.error.code).toBe(
      "CONVERSATION_NOT_FOUND",
    );

    const other = await createConversation();
    expect(other.id).not.toBe(id);

    const crossConversation = await request(app)
      .get(`/api/messages/${other.id}`)
      .set("Authorization", bearer(token));
    expect(crossConversation.status).toBe(404);

    await stored!.update({
      tokenExpiresAt: new Date(Date.now() - 1_000),
    });

    const expired = await request(app)
      .get(`/api/messages/${id}`)
      .set("Authorization", bearer(token));
    expect(expired.status).toBe(404);
  });

  it("validates input, stores markup as text, and blocks duplicates", async () => {
    const invalid = await request(app)
      .post("/api/messages")
      .send(conversationInput({ contactEmail: "not-an-email" }));
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const honeypot = await request(app)
      .post("/api/messages")
      .send(conversationInput({ website: "https://spam.example" }));
    expect(honeypot.status).toBe(202);
    expect(await GuestConversationModel.count()).toBe(0);

    const payload =
      '<script>alert("xss")</script><img src=x onerror="alert(1)">';
    const first = await createConversation({ message: payload });
    expect(first.response.status).toBe(201);

    const storedMessage = await ConversationMessageModel.findOne({
      where: { conversationId: first.id },
    });
    expect(storedMessage?.body).toBe(payload);

    const read = await request(app)
      .get(`/api/messages/${first.id}`)
      .set("Authorization", bearer(first.token));
    expect(read.body.data.messages[0].body).toBe(payload);
    expect(JSON.stringify(read.body)).not.toContain("&lt;script");

    const duplicateConversation = await request(app)
      .post("/api/messages")
      .send(first.input);
    expect(duplicateConversation.status).toBe(409);
    expect(duplicateConversation.body.error.code).toBe(
      "DUPLICATE_CONVERSATION",
    );
    expect(await GuestConversationModel.count()).toBe(1);

    const replyPayload = `A follow-up ${randomUUID()}`;
    const sent = await request(app)
      .post(`/api/messages/${first.id}/messages`)
      .set("Authorization", bearer(first.token))
      .send({ body: replyPayload });
    expect(sent.status).toBe(201);
    expect(sent.body.data.message.body).toBe(replyPayload);

    const duplicateMessage = await request(app)
      .post(`/api/messages/${first.id}/messages`)
      .set("Authorization", bearer(first.token))
      .send({ body: replyPayload });
    expect(duplicateMessage.status).toBe(409);
    expect(duplicateMessage.body.error.code).toBe("DUPLICATE_MESSAGE");
    expect(
      await ConversationMessageModel.count({
        where: { conversationId: first.id },
      }),
    ).toBe(2);
  });

  it("enforces staff roles, read state, replies, and conversation status", async () => {
    const first = await createConversation();
    const second = await createConversation();

    await request(app).get("/api/admin/messages").expect(401);

    const editorList = await editorLogin.agent.get("/api/admin/messages");
    expect(editorList.status).toBe(403);

    const moderatorList = await moderatorLogin.agent.get(
      "/api/admin/messages",
    );
    expect(moderatorList.status).toBe(200);
    expect(moderatorList.body.data).toHaveLength(2);
    expect(moderatorList.body.meta.total).toBe(2);
    expect(moderatorList.body.data[0].unreadCount).toBe(1);
    expect(JSON.stringify(moderatorList.body)).not.toContain(
      "accessTokenHash",
    );
    expect(JSON.stringify(moderatorList.body)).not.toContain(
      first.token,
    );

    const detail = await moderatorLogin.agent.get(
      `/api/admin/messages/${first.id}`,
    );
    expect(detail.status).toBe(200);
    expect(detail.body.data.messages).toHaveLength(1);
    expect(detail.body.data.contactEmail).toBe(
      first.input.contactEmail.toLowerCase(),
    );
    expect(detail.body.data.unreadCount).toBe(1);

    const readWithoutCsrf = await moderatorLogin.agent.post(
      `/api/admin/messages/${first.id}/read`,
    );
    expect(readWithoutCsrf.status).toBe(403);

    const markedRead = await moderatorLogin.agent
      .post(`/api/admin/messages/${first.id}/read`)
      .set("X-CSRF-Token", moderatorLogin.csrf);
    expect(markedRead.status).toBe(204);

    const afterRead = await moderatorLogin.agent.get(
      `/api/admin/messages/${first.id}`,
    );
    expect(afterRead.body.data.unreadCount).toBe(0);

    const listAfterRead = await moderatorLogin.agent.get(
      "/api/admin/messages",
    );
    expect(
      listAfterRead.body.data.find(
        (conversation: { id: string }) => conversation.id === first.id,
      )?.unreadCount,
    ).toBe(0);

    const replyBody = "Thank you for contacting the publication.";
    const replyWithoutCsrf = await moderatorLogin.agent
      .post(`/api/admin/messages/${first.id}/messages`)
      .send({ body: replyBody });
    expect(replyWithoutCsrf.status).toBe(403);

    const reply = await moderatorLogin.agent
      .post(`/api/admin/messages/${first.id}/messages`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ body: replyBody });
    expect(reply.status).toBe(201);
    expect(reply.body.data.status).toBe("awaiting_response");
    expect(reply.body.data.message.senderType).toBe("admin");

    const guestRead = await request(app)
      .get(`/api/messages/${first.id}`)
      .set("Authorization", bearer(first.token));
    expect(guestRead.status).toBe(200);
    expect(guestRead.body.data.status).toBe("awaiting_response");
    expect(guestRead.body.data.messages).toHaveLength(2);
    expect(guestRead.body.data.messages[1].body).toBe(replyBody);
    expect(guestRead.body.data.messages[1].senderType).toBe("admin");

    const guestMarkedRead = await request(app)
      .post(`/api/messages/${first.id}/read`)
      .set("Authorization", bearer(first.token));
    expect(guestMarkedRead.status).toBe(204);

    const closeWithoutCsrf = await moderatorLogin.agent
      .patch(`/api/admin/messages/${first.id}`)
      .send({ status: "closed" });
    expect(closeWithoutCsrf.status).toBe(403);

    const closed = await moderatorLogin.agent
      .patch(`/api/admin/messages/${first.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ status: "closed" });
    expect(closed.status).toBe(200);
    expect(closed.body.data.status).toBe("closed");

    const replyToClosed = await request(app)
      .post(`/api/messages/${first.id}/messages`)
      .set("Authorization", bearer(first.token))
      .send({ body: "Can I still reply?" });
    expect(replyToClosed.status).toBe(409);
    expect(replyToClosed.body.error.code).toBe("CONVERSATION_CLOSED");

    const audit = await AuditLogModel.findOne({
      where: {
        action: "conversation.replied",
        entityId: first.id,
      },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit?.metadata)).not.toContain(replyBody);

    const otherConversation = await request(app)
      .get(`/api/messages/${second.id}`)
      .set("Authorization", bearer(first.token));
    expect(otherConversation.status).toBe(404);
  });

  it("rate-limits new conversations", async () => {
    const statuses: number[] = [];

    for (let index = 0; index < 6; index += 1) {
      const response = await request(app)
        .post("/api/messages")
        .send(conversationInput());
      statuses.push(response.status);
    }

    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses).toContain(429);
  });

  it("rate-limits guest messages", async () => {
    const first = await createConversation();
    const statuses: number[] = [];

    for (let index = 0; index < 21; index += 1) {
      const response = await request(app)
        .post(`/api/messages/${first.id}/messages`)
        .set("Authorization", bearer(first.token))
        .send({ body: `Rate-limit test message ${index} ${randomUUID()}` });
      statuses.push(response.status);
    }

    expect(statuses.filter((status) => status === 201)).toHaveLength(20);
    expect(statuses[statuses.length - 1]).toBe(429);

    const readAfterLimit = await request(app)
      .get(`/api/messages/${first.id}`)
      .set("Authorization", bearer(first.token));
    expect(readAfterLimit.status).toBe(200);
    expect(readAfterLimit.body.data.messages.length).toBeGreaterThan(20);
  });

  it("authorizes guest and staff Socket.IO subscriptions", async () => {
    const first = await createConversation();
    const second = await createConversation();
    const url = await startMessagingServer();

    const guestSocket = socketFor(url);
    await waitForConnection(guestSocket);

    const deniedGuest = await emitWithAck<{
      ok: boolean;
      error?: { code?: string };
    }>(guestSocket, MESSAGING_EVENTS.SUBSCRIBE, {
      conversationId: first.id,
      accessToken: "x".repeat(43),
    });
    expect(deniedGuest.ok).toBe(false);
    expect(deniedGuest.error?.code).toBe("CONVERSATION_ACCESS_DENIED");

    const allowedGuest = await emitWithAck<{ ok: boolean }>(
      guestSocket,
      MESSAGING_EVENTS.SUBSCRIBE,
      {
        conversationId: first.id,
        accessToken: first.token,
      },
    );
    expect(allowedGuest.ok).toBe(true);

    guestSocket.disconnect();
    await waitForConnection(guestSocket);
    const resubscribedGuest = await emitWithAck<{ ok: boolean }>(
      guestSocket,
      MESSAGING_EVENTS.SUBSCRIBE,
      {
        conversationId: first.id,
        accessToken: first.token,
      },
    );
    expect(resubscribedGuest.ok).toBe(true);

    const guestMessageEvent = waitForSocketEvent<{
      conversationId: string;
      message: { body: string };
    }>(guestSocket, MESSAGING_EVENTS.MESSAGE);
    const followUp = `Live guest message ${randomUUID()}`;
    const sent = await request(app)
      .post(`/api/messages/${first.id}/messages`)
      .set("Authorization", bearer(first.token))
      .send({ body: followUp });
    expect(sent.status).toBe(201);

    const received = await guestMessageEvent;
    expect(received.conversationId).toBe(first.id);
    expect(received.message.body).toBe(followUp);

    const guestWithWrongConversation = await emitWithAck<{ ok: boolean }>(
      guestSocket,
      MESSAGING_EVENTS.SUBSCRIBE,
      {
        conversationId: second.id,
        accessToken: first.token,
      },
    );
    expect(guestWithWrongConversation.ok).toBe(false);

    const adminSocket = socketFor(url, moderatorLogin.sessionCookie);
    await waitForConnection(adminSocket);

    const adminInboxEvent = waitForSocketEvent<{
      conversationId: string;
    }>(adminSocket, MESSAGING_EVENTS.INBOX);
    const adminReply = await moderatorLogin.agent
      .post(`/api/admin/messages/${first.id}/messages`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ body: "A live staff reply." });
    expect(adminReply.status).toBe(201);

    const inboxEvent = await adminInboxEvent;
    expect(inboxEvent.conversationId).toBe(first.id);

    const adminSubscribe = await emitWithAck<{ ok: boolean }>(
      adminSocket,
      MESSAGING_EVENTS.SUBSCRIBE,
      { conversationId: second.id },
    );
    expect(adminSubscribe.ok).toBe(true);

    adminSocket.disconnect();
    await waitForConnection(adminSocket);
    const inboxAfterReconnect = waitForSocketEvent<{
      conversationId: string;
    }>(adminSocket, MESSAGING_EVENTS.INBOX);
    const secondReply = await moderatorLogin.agent
      .post(`/api/admin/messages/${first.id}/messages`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ body: `A second live staff reply ${randomUUID()}.` });
    expect(secondReply.status).toBe(201);
    expect((await inboxAfterReconnect).conversationId).toBe(first.id);

    const editorSocket = socketFor(url, editorLogin.sessionCookie);
    await waitForConnection(editorSocket);

    const editorSubscribe = await emitWithAck<{ ok: boolean }>(
      editorSocket,
      MESSAGING_EVENTS.SUBSCRIBE,
      { conversationId: second.id },
    );
    expect(editorSubscribe.ok).toBe(false);
  }, 15_000);
});
