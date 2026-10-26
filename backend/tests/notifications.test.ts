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
import { NOTIFICATION_EVENTS } from "../src/notifications/realtime.js";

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

const describeNotifications = testDatabaseUrl ? describe : describe.skip;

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

function waitForSocketEvent<T>(
  socket: Socket,
  event: string,
  timeoutMs = 4_000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for socket event "${event}"`));
    }, timeoutMs);

    const handler = (payload: T) => {
      clearTimeout(timeout);
      resolve(payload);
    };

    socket.once(event, handler);
  });
}

function waitForConnection(socket: Socket, timeoutMs = 4_000): Promise<void> {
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

describeNotifications("real-time notifications", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let createApp: typeof import("../src/app.js").createApp;
  let attachMessagingSocket: typeof import("../src/messaging/socket.js").attachMessagingSocket;
  let NotificationModel: typeof import("../src/models/notification.js").Notification;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let hashPassword: (password: string) => Promise<string>;
  let notificationService: typeof import("../src/notifications/service.js");
  let adminLogin: LoginResult;
  let moderatorLogin: LoginResult;
  let adminUser: import("../src/models/admin-user.js").AdminUser;
  let moderatorUser: import("../src/models/admin-user.js").AdminUser;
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
      email: `${roleName}-${randomUUID()}@notifications.test`,
      passwordHash: await hashPassword(testPassword),
      displayName,
      roleId: role.id,
      isActive: true,
      lastLoginAt: null,
    });
  }

  async function startSocketServer() {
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
    const modelsModule = await import("../src/models/index.js");
    const serviceModule = await import("../src/notifications/service.js");

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    createApp = appModule.createApp;
    attachMessagingSocket = socketModule.attachMessagingSocket;
    NotificationModel = modelsModule.Notification;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    hashPassword = passwordModule.hashPassword;
    notificationService = serviceModule;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    adminUser = await createStaff("administrator", "Notifications Admin");
    moderatorUser = await createStaff("moderator", "Notifications Moderator");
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

    await NotificationModel.destroy({ where: {} });

    app = createApp({ contentRevalidator: async () => {} });
    adminLogin = await login(adminUser.email);
    moderatorLogin = await login(moderatorUser.email);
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

    const { createMigrator } = await import("../src/database/migrator.js");
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  // ── Service layer tests ────────────────────────────────────────────────────

  it("creates a notification and returns it in the list", async () => {
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "New conversation",
      body: "A new conversation was started.",
      entityType: "conversation",
      entityId: randomUUID(),
    });

    expect(notification).not.toBeNull();
    expect(notification!.id).toBeTruthy();
    expect(notification!.recipientId).toBe(adminUser.id);
    expect(notification!.readAt).toBeNull();

    const { notifications, total } = await notificationService.listNotifications(
      adminUser.id,
      { limit: 25, offset: 0 },
    );

    expect(total).toBe(1);
    expect(notifications[0]?.id).toBe(notification!.id);
  });

  it("prevents duplicate notifications with the same dedupeKey", async () => {
    const dedupeKey = `test-dedupe:${randomUUID()}`;
    const entityId = randomUUID();

    const first = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "New conversation",
      body: "First.",
      entityId,
      dedupeKey,
    });

    const second = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "New conversation",
      body: "Duplicate.",
      entityId,
      dedupeKey,
    });

    expect(first).not.toBeNull();
    expect(second).toBeNull(); // deduped

    const { total } = await notificationService.listNotifications(adminUser.id, {
      limit: 25,
      offset: 0,
    });
    expect(total).toBe(1);
  });

  it("returns unread count correctly", async () => {
    expect(
      await notificationService.countUnreadNotifications(adminUser.id),
    ).toBe(0);

    const n1 = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "First",
      body: "Body.",
    });
    const n2 = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_guest_message",
      title: "Second",
      body: "Body.",
    });

    expect(n1).not.toBeNull();
    expect(n2).not.toBeNull();
    expect(
      await notificationService.countUnreadNotifications(adminUser.id),
    ).toBe(2);

    await notificationService.markNotificationRead(n1!.id, adminUser.id);
    expect(
      await notificationService.countUnreadNotifications(adminUser.id),
    ).toBe(1);

    await notificationService.markAllNotificationsRead(adminUser.id);
    expect(
      await notificationService.countUnreadNotifications(adminUser.id),
    ).toBe(0);
  });

  it("marks single notification read idempotently", async () => {
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Test",
      body: "Body.",
    });

    expect(notification).not.toBeNull();

    const firstUpdate = await notificationService.markNotificationRead(
      notification!.id,
      adminUser.id,
    );
    expect(firstUpdate).toBe(true);

    const secondUpdate = await notificationService.markNotificationRead(
      notification!.id,
      adminUser.id,
    );
    expect(secondUpdate).toBe(false); // already read — idempotent
  });

  it("cannot mark another user's notification read", async () => {
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Admin only",
      body: "Body.",
    });

    expect(notification).not.toBeNull();

    const result = await notificationService.markNotificationRead(
      notification!.id,
      moderatorUser.id, // wrong user
    );
    expect(result).toBe(false);

    // Original notification is still unread.
    await notification!.reload();
    expect(notification!.readAt).toBeNull();
  });

  it("filters by unreadOnly", async () => {
    const n1 = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Read",
      body: "Body.",
    });
    const n2 = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_guest_message",
      title: "Unread",
      body: "Body.",
    });

    expect(n1).not.toBeNull();
    expect(n2).not.toBeNull();

    await notificationService.markNotificationRead(n1!.id, adminUser.id);

    const { notifications: allNotifs } = await notificationService.listNotifications(
      adminUser.id,
      { limit: 25, offset: 0, unreadOnly: false },
    );
    expect(allNotifs).toHaveLength(2);

    const { notifications: unreadNotifs } = await notificationService.listNotifications(
      adminUser.id,
      { limit: 25, offset: 0, unreadOnly: true },
    );
    expect(unreadNotifs).toHaveLength(1);
    expect(unreadNotifs[0]?.id).toBe(n2!.id);
  });

  // ── REST API tests ─────────────────────────────────────────────────────────

  it("GET /api/admin/notifications requires authentication", async () => {
    const response = await request(app).get("/api/admin/notifications");
    expect(response.status).toBe(401);
  });

  it("GET /api/admin/notifications returns the authenticated user's notifications only", async () => {
    // Create one notification for admin, one for moderator.
    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Admin notification",
      body: "Body.",
    });
    await notificationService.createNotification({
      recipientId: moderatorUser.id,
      type: "new_conversation",
      title: "Moderator notification",
      body: "Body.",
    });

    const response = await adminLogin.agent.get("/api/admin/notifications");
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe("Admin notification");
    expect(response.body.meta.total).toBe(1);

    // Cache-Control no-store.
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("GET /api/admin/notifications supports unread filter", async () => {
    const n1 = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "To read",
      body: "Body.",
    });
    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_guest_message",
      title: "Still unread",
      body: "Body.",
    });

    await notificationService.markNotificationRead(n1!.id, adminUser.id);

    const allResponse = await adminLogin.agent.get(
      "/api/admin/notifications?limit=25",
    );
    expect(allResponse.body.data).toHaveLength(2);

    const unreadResponse = await adminLogin.agent.get(
      "/api/admin/notifications?unread=true",
    );
    expect(unreadResponse.body.data).toHaveLength(1);
    expect(unreadResponse.body.data[0].title).toBe("Still unread");
  });

  it("GET /api/admin/notifications/unread-count returns the correct count", async () => {
    const countBefore = await adminLogin.agent.get(
      "/api/admin/notifications/unread-count",
    );
    expect(countBefore.status).toBe(200);
    expect(countBefore.body.data.count).toBe(0);

    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "New one",
      body: "Body.",
    });

    const countAfter = await adminLogin.agent.get(
      "/api/admin/notifications/unread-count",
    );
    expect(countAfter.body.data.count).toBe(1);

    // Moderator's count is separate.
    const modCount = await moderatorLogin.agent.get(
      "/api/admin/notifications/unread-count",
    );
    expect(modCount.body.data.count).toBe(0);
  });

  it("POST /api/admin/notifications/:id/read requires CSRF", async () => {
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "CSRF test",
      body: "Body.",
    });

    const noCsrf = await adminLogin.agent.post(
      `/api/admin/notifications/${notification!.id}/read`,
    );
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("POST /api/admin/notifications/:id/read marks a notification read", async () => {
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Mark read test",
      body: "Body.",
    });

    expect(notification).not.toBeNull();

    const response = await adminLogin.agent
      .post(`/api/admin/notifications/${notification!.id}/read`)
      .set("X-CSRF-Token", adminLogin.csrf);

    expect(response.status).toBe(204);

    await notification!.reload();
    expect(notification!.readAt).not.toBeNull();
  });

  it("POST /api/admin/notifications/:id/read returns 404 for another user's notification", async () => {
    const notification = await notificationService.createNotification({
      recipientId: moderatorUser.id,
      type: "new_conversation",
      title: "Moderator's notification",
      body: "Body.",
    });

    expect(notification).not.toBeNull();

    // Admin tries to mark moderator's notification as read.
    const response = await adminLogin.agent
      .post(`/api/admin/notifications/${notification!.id}/read`)
      .set("X-CSRF-Token", adminLogin.csrf);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOTIFICATION_NOT_FOUND");

    // Moderator's notification is still unread.
    await notification!.reload();
    expect(notification!.readAt).toBeNull();
  });

  it("POST /api/admin/notifications/read-all marks all as read", async () => {
    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "First",
      body: "Body.",
    });
    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_guest_message",
      title: "Second",
      body: "Body.",
    });

    const response = await adminLogin.agent
      .post("/api/admin/notifications/read-all")
      .set("X-CSRF-Token", adminLogin.csrf);

    expect(response.status).toBe(200);
    expect(response.body.data.count).toBe(2);

    const countResponse = await adminLogin.agent.get(
      "/api/admin/notifications/unread-count",
    );
    expect(countResponse.body.data.count).toBe(0);
  });

  // ── Socket.IO tests ────────────────────────────────────────────────────────

  it("admin auto-joins their notification room on connect", async () => {
    const url = await startSocketServer();
    const adminSocket = socketFor(url, adminLogin.sessionCookie);

    await waitForConnection(adminSocket);
    expect(adminSocket.connected).toBe(true);

    // The socket is in the room — verified indirectly by receiving events below.
  });

  it("emits notification:new when a notification is published to the realtime bus", async () => {
    const url = await startSocketServer();
    const adminSocket = socketFor(url, adminLogin.sessionCookie);

    await waitForConnection(adminSocket);

    // Import realtime bus after the socket server is created to share the singleton.
    const { notificationsRealtime } = await import(
      "../src/notifications/realtime.js"
    );
    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Socket test notification",
      body: "Body.",
      entityType: "conversation",
      entityId: randomUUID(),
    });

    expect(notification).not.toBeNull();

    const eventPromise = waitForSocketEvent<{
      notification: unknown;
      unreadCount: number;
    }>(adminSocket, NOTIFICATION_EVENTS.NEW);

    const unreadCount = await notificationService.countUnreadNotifications(
      adminUser.id,
    );
    notificationsRealtime.publish({
      type: "new",
      recipientId: adminUser.id,
      notification: notificationService.serializeNotification(notification!),
      unreadCount,
    });

    const payload = await eventPromise;
    expect(payload.unreadCount).toBe(unreadCount);

    const n = payload.notification as Record<string, unknown>;
    expect(n["id"]).toBe(notification!.id);
    expect(n["title"]).toBe("Socket test notification");
    // body is intentionally present but message text should not include private data
    expect(n["body"]).toBeTruthy();
  });

  it("different admin does not receive another admin's notification events", async () => {
    const url = await startSocketServer();
    const adminSocket = socketFor(url, adminLogin.sessionCookie);
    const moderatorSocket = socketFor(url, moderatorLogin.sessionCookie);

    await Promise.all([
      waitForConnection(adminSocket),
      waitForConnection(moderatorSocket),
    ]);

    const { notificationsRealtime } = await import(
      "../src/notifications/realtime.js"
    );

    const notification = await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Admin-only notification",
      body: "Body.",
    });

    expect(notification).not.toBeNull();

    // Moderator should NOT receive an event destined for admin.
    let moderatorReceivedEvent = false;
    moderatorSocket.on(NOTIFICATION_EVENTS.NEW, () => {
      moderatorReceivedEvent = true;
    });

    notificationsRealtime.publish({
      type: "new",
      recipientId: adminUser.id,
      notification: notificationService.serializeNotification(notification!),
      unreadCount: 1,
    });

    // Wait briefly to ensure the event has time to (incorrectly) arrive.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(moderatorReceivedEvent).toBe(false);
  });

  it("emits notification:count when mark-all-read is called via REST API", async () => {
    const url = await startSocketServer();
    const adminSocket = socketFor(url, adminLogin.sessionCookie);

    await waitForConnection(adminSocket);

    await notificationService.createNotification({
      recipientId: adminUser.id,
      type: "new_conversation",
      title: "Will be cleared",
      body: "Body.",
    });

    const countEventPromise = waitForSocketEvent<{ unreadCount: number }>(
      adminSocket,
      NOTIFICATION_EVENTS.COUNT,
    );

    // Mark all read via the REST API (which publishes a count event internally).
    await adminLogin.agent
      .post("/api/admin/notifications/read-all")
      .set("X-CSRF-Token", adminLogin.csrf);

    const countPayload = await countEventPromise;
    expect(countPayload.unreadCount).toBe(0);
  });

  // ── Notification triggers ─────────────────────────────────────────────────

  it("creating a guest conversation creates notifications for all active admins", async () => {
    // All active admins should receive a notification.
    const allAdminIds = await notificationService.findAllActiveAdminIds();
    expect(allAdminIds).toContain(adminUser.id);
    expect(allAdminIds).toContain(moderatorUser.id);

    const subject = `Test subject ${randomUUID().slice(0, 8)}`;
    const response = await request(app)
      .post("/api/messages")
      .send({
        subject,
        contactName: "Reader",
        contactEmail: `reader-${randomUUID()}@example.test`,
        message: "A test message.",
        website: "",
      });

    expect(response.status).toBe(201);

    // Wait for the async notification fan-out.
    await new Promise((resolve) => setTimeout(resolve, 200));

    const { notifications } = await notificationService.listNotifications(
      adminUser.id,
      { limit: 25, offset: 0 },
    );

    const conversationNotification = notifications.find(
      (n) => n.entityId === (response.body.data.id as string),
    );
    expect(conversationNotification).toBeTruthy();
    expect(conversationNotification!.type).toBe("new_conversation");
    // The notification must not contain message body text.
    expect(conversationNotification!.body).not.toContain("A test message");

    // Moderator also receives a notification (all admins fan-out).
    const { notifications: modNotifs } = await notificationService.listNotifications(
      moderatorUser.id,
      { limit: 25, offset: 0 },
    );
    const modConversationNotification = modNotifs.find(
      (n) => n.entityId === (response.body.data.id as string),
    );
    expect(modConversationNotification).toBeTruthy();
  });
});
