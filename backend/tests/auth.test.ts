import { randomUUID } from "node:crypto";
import type { Express } from "express";
import type { Sequelize } from "sequelize";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AdminSession } from "../src/models/admin-session.js";
import type { AdminUser } from "../src/models/admin-user.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const initialPassword = "CorrectHorseBattery1";
const replacementPassword = "A-Safer-Password-2026";

if (testDatabaseUrl) {
  const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");

  if (!databaseName.toLowerCase().includes("test")) {
    throw new Error(
      "TEST_DATABASE_URL must point to a database whose name contains 'test'",
    );
  }
}

const describeAuthentication = testDatabaseUrl ? describe : describe.skip;

describeAuthentication("administrative authentication", () => {
  let app: Express;
  let sequelize: Sequelize;
  let initialAdmin: AdminUser;
  let createApp: () => Express;
  let createInitialAdministrator: (input: {
    email: string;
    displayName: string;
    password: string;
  }) => Promise<AdminUser>;
  let requestPasswordReset: (
    email: string,
    requestId: string,
  ) => Promise<{ rawToken: string; expiresAt: Date } | null>;
  let hashPassword: (password: string) => Promise<string>;
  let hashToken: (token: string) => string;
  let AdminUserModel: typeof AdminUser;
  let AdminSessionModel: typeof AdminSession;
  let AdminPasswordResetTokenModel: typeof import("../src/models/admin-password-reset-token.js").AdminPasswordResetToken;
  let AdminInvitationModel: typeof import("../src/models/admin-invitation.js").AdminInvitation;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let cleanupExpiredAuthRecords: typeof import("../src/auth/cleanup-service.js").cleanupExpiredAuthRecords;
  let closeDatabase: () => Promise<void>;
  let emailAdapterModule: typeof import("../src/email/adapter.js");
  let previousEmailAdapter: import("../src/email/adapter.js").EmailAdapter | undefined;
  const sentMessages: Array<{ to: string; subject: string; text: string }> = [];

  async function getRoleId(roleName: string): Promise<string> {
    const role = await RoleModel.findOne({ where: { name: roleName } });

    if (!role) {
      throw new Error(`Role ${roleName} was not seeded`);
    }

    return role.id;
  }

  async function createStaff(
    roleName: string,
    options: { isActive?: boolean } = {},
  ): Promise<{ user: AdminUser; email: string; password: string }> {
    const email = `${roleName}-${randomUUID()}@example.test`;
    const user = await AdminUserModel.create({
      email,
      passwordHash: await hashPassword(initialPassword),
      displayName: `Test ${roleName}`,
      roleId: await getRoleId(roleName),
      isActive: options.isActive ?? true,
      lastLoginAt: null,
    });

    return { user, email, password: initialPassword };
  }

  async function login(
    email: string,
    password = initialPassword,
  ) {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/admin/auth/login")
      .send({ email, password });

    expect(response.status).toBe(200);

    return {
      agent,
      csrfToken: response.body.data.csrfToken as string,
      response,
    };
  }

  function readSessionCookie(response: request.Response): string {
    const rawHeaders = response.headers["set-cookie"] as unknown;
    const headers = Array.isArray(rawHeaders)
      ? rawHeaders
      : typeof rawHeaders === "string"
        ? [rawHeaders]
        : [];
    const sessionHeader = headers.find((header) =>
      header.startsWith("mbv_admin_session="),
    );

    if (!sessionHeader) {
      throw new Error("Session cookie was not set");
    }

    const value = sessionHeader.split(";")[0]?.split("=")[1];

    if (!value) {
      throw new Error("Session cookie was empty");
    }

    return decodeURIComponent(value);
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
    process.env.BREVO_API_KEY = "xkeysib-test-api-key-that-is-never-used";
    process.env.EMAIL_FROM = "The Middle Belt Voice <noreply@example.test>";
    process.env.EMAIL_SITE_BASE_URL = "https://www.middlebeltvoice.test";

    const databaseModule = await import("../src/database/sequelize.js");
    const migratorModule = await import("../src/database/migrator.js");
    const appModule = await import("../src/app.js");
    const authServiceModule = await import(
      "../src/auth/admin-auth-service.js"
    );
    const passwordModule = await import("../src/auth/password.js");
    const tokenModule = await import("../src/auth/tokens.js");
    const cleanupModule = await import("../src/auth/cleanup-service.js");
    const modelsModule = await import("../src/models/index.js");
    emailAdapterModule = await import("../src/email/adapter.js");

    createApp = appModule.createApp;
    createInitialAdministrator =
      authServiceModule.createInitialAdministrator;
    requestPasswordReset = authServiceModule.requestPasswordReset;
    hashPassword = passwordModule.hashPassword;
    hashToken = tokenModule.hashToken;
    cleanupExpiredAuthRecords = cleanupModule.cleanupExpiredAuthRecords;
    closeDatabase = databaseModule.closeDatabase;
    AdminUserModel = modelsModule.AdminUser;
    AdminSessionModel = modelsModule.AdminSession;
    AdminPasswordResetTokenModel =
      modelsModule.AdminPasswordResetToken;
    AdminInvitationModel = modelsModule.AdminInvitation;
    RoleModel = modelsModule.Role;
    sequelize = databaseModule.getSequelize();

    previousEmailAdapter = emailAdapterModule.setEmailAdapter({
      send: async (message) => {
        sentMessages.push(message);
        return { messageId: `test-${randomUUID()}`, accepted: true };
      },
      close: async () => {},
    });

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    initialAdmin = await createInitialAdministrator({
      email: "initial-admin@example.test",
      displayName: "Initial Administrator",
      password: initialPassword,
    });
    app = createApp();
  }, 60_000);

  afterAll(async () => {
    if (!sequelize) {
      return;
    }

    const { createMigrator } = await import(
      "../src/database/migrator.js"
    );
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
    if (emailAdapterModule && previousEmailAdapter) {
      emailAdapterModule.setEmailAdapter(previousEmailAdapter);
    }
  }, 60_000);

  it("creates the initial administrator once and rejects a second attempt", async () => {
    expect(initialAdmin.email).toBe("initial-admin@example.test");
    expect(initialAdmin.passwordHash).not.toBe(initialPassword);

    await expect(
      createInitialAdministrator({
        email: "another-admin@example.test",
        displayName: "Another Administrator",
        password: initialPassword,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "ADMINISTRATOR_ALREADY_EXISTS",
    });
  });

  it("rejects unauthenticated administrative access", async () => {
    await request(app).get("/api/admin/auth/me").expect(401);
    await request(app).get("/api/admin/audit-logs").expect(401);
    await request(app).get("/api/admin/staff").expect(401);
    await request(app).post("/api/admin/auth/logout").expect(401);
  });

  it("logs in with a secure session cookie and returns no password hash", async () => {
    const { response, csrfToken } = await login(
      "initial-admin@example.test",
    );

    expect(response.body.data.user).toMatchObject({
      email: "initial-admin@example.test",
      displayName: "Initial Administrator",
      role: { name: "administrator" },
    });
    expect(response.body.data.permissions).toContain("audit:read");
    expect(response.body.data.csrfToken).toEqual(csrfToken);
    expect(JSON.stringify(response.body)).not.toContain("passwordHash");
    expect(JSON.stringify(response.body)).not.toContain(initialPassword);

    const rawCookies = response.headers["set-cookie"] as unknown;
    const cookieHeaders = Array.isArray(rawCookies)
      ? rawCookies
      : [rawCookies];
    const sessionCookie = cookieHeaders.find(
      (header): header is string =>
        typeof header === "string" &&
        header.startsWith("mbv_admin_session="),
    );
    const csrfCookie = cookieHeaders.find(
      (header): header is string =>
        typeof header === "string" &&
        header.startsWith("mbv_admin_csrf="),
    );

    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).toContain("SameSite=Lax");
    expect(sessionCookie).toContain("Path=/");
    expect(csrfCookie).not.toContain("HttpOnly");
    expect(csrfCookie).toContain("SameSite=Lax");
    expect(sessionCookie).not.toContain(initialPassword);

    const rawSessionToken = readSessionCookie(response);
    const session = await AdminSessionModel.findOne({
      where: { adminUserId: initialAdmin.id },
      order: [["createdAt", "DESC"]],
    });

    expect(session).not.toBeNull();
    expect(session?.tokenHash).not.toBe(rawSessionToken);
    expect(session?.tokenHash).toBe(hashToken(rawSessionToken));
  });

  it("returns the current administrator and rotates a missing CSRF cookie", async () => {
    const { agent } = await login("initial-admin@example.test");
    const response = await agent.get("/api/admin/auth/me").expect(200);

    expect(response.body.data.user.email).toBe(
      "initial-admin@example.test",
    );
    expect(response.body.data.csrfToken).toEqual(expect.any(String));
  });

  it("does not reveal whether an email belongs to an inactive account", async () => {
    const inactive = await createStaff("editor", { isActive: false });
    const inactiveResponse = await request(app)
      .post("/api/admin/auth/login")
      .send({ email: inactive.email, password: inactive.password });
    const unknownResponse = await request(app)
      .post("/api/admin/auth/login")
      .send({
        email: `unknown-${randomUUID()}@example.test`,
        password: initialPassword,
      });

    expect(inactiveResponse.status).toBe(401);
    expect(unknownResponse.status).toBe(401);
    expect(inactiveResponse.body.error.code).toBe(
      unknownResponse.body.error.code,
    );
    expect(inactiveResponse.body.error.message).toBe(
      unknownResponse.body.error.message,
    );
  });

  it("rejects an invalid login payload without leaking details", async () => {
    const response = await request(app)
      .post("/api/admin/auth/login")
      .send({ email: "not-an-email", password: initialPassword })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.requestId).toBe(
      response.headers["x-request-id"],
    );
  });

  it("requires a matching CSRF token for logout", async () => {
    const { agent, csrfToken } = await login(
      "initial-admin@example.test",
    );

    await agent.post("/api/admin/auth/logout").expect(403);
    await agent
      .post("/api/admin/auth/logout")
      .set("X-CSRF-Token", `${csrfToken}-wrong`)
      .expect(403);

    await agent
      .post("/api/admin/auth/logout")
      .set("X-CSRF-Token", csrfToken)
      .expect(204);
    await agent.get("/api/admin/auth/me").expect(401);
  });

  it("rejects an expired session", async () => {
    const staff = await createStaff("editor");
    const { agent } = await login(staff.email);

    await AdminSessionModel.update(
      { expiresAt: new Date(Date.now() - 1_000) },
      { where: { adminUserId: staff.user.id } },
    );

    await agent.get("/api/admin/auth/me").expect(401);
  });

  it("revokes all sessions when requested", async () => {
    const staff = await createStaff("moderator");
    const first = await login(staff.email);
    const second = await login(staff.email);

    await first.agent
      .post("/api/admin/auth/logout-all")
      .set("X-CSRF-Token", first.csrfToken)
      .expect(204);

    await first.agent.get("/api/admin/auth/me").expect(401);
    await second.agent.get("/api/admin/auth/me").expect(401);
  });

  it("enforces role permissions on administrator-only audit access", async () => {
    const editor = await createStaff("editor");
    const moderator = await createStaff("moderator");
    const administrator = await createStaff("administrator");
    const editorLogin = await login(editor.email);
    const moderatorLogin = await login(moderator.email);
    const administratorLogin = await login(administrator.email);

    await editorLogin.agent.get("/api/admin/audit-logs").expect(403);
    await moderatorLogin.agent.get("/api/admin/audit-logs").expect(403);

    const response = await administratorLogin.agent
      .get("/api/admin/audit-logs?limit=100")
      .expect(200);

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: "auth.login_succeeded" }),
      ]),
    );
  });

  it("returns generic recovery responses for known and unknown emails", async () => {
    const staff = await createStaff("editor");
    const known = await request(app)
      .post("/api/admin/auth/password/forgot")
      .send({ email: staff.email })
      .expect(202);
    const unknown = await request(app)
      .post("/api/admin/auth/password/forgot")
      .send({
        email: `missing-${randomUUID()}@example.test`,
      })
      .expect(202);

    expect(known.body).toEqual(unknown.body);

    const token = await AdminPasswordResetTokenModel.findOne({
      where: { adminUserId: staff.user.id },
    });

    expect(token).not.toBeNull();
    expect(token?.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(token?.usedAt).toBeNull();
  });

  it("resets a password once, revokes sessions, and stores only token hashes", async () => {
    const staff = await createStaff("administrator");
    const staffLogin = await login(staff.email);
    const reset = await requestPasswordReset(staff.email, "test");
    expect(reset).not.toBeNull();

    const tokenRecord = await AdminPasswordResetTokenModel.findOne({
      where: { adminUserId: staff.user.id },
      order: [["createdAt", "DESC"]],
    });

    expect(tokenRecord?.tokenHash).toBe(hashToken(reset?.rawToken ?? ""));
    expect(tokenRecord?.tokenHash).not.toBe(reset?.rawToken);

    await request(app)
      .post("/api/admin/auth/password/reset")
      .send({
        token: reset?.rawToken,
        password: replacementPassword,
      })
      .expect(200);

    await staffLogin.agent.get("/api/admin/auth/me").expect(401);

    await request(app)
      .post("/api/admin/auth/password/reset")
      .send({
        token: reset?.rawToken,
        password: replacementPassword,
      })
      .expect(400);

    await request(app)
      .post("/api/admin/auth/login")
      .send({ email: staff.email, password: initialPassword })
      .expect(401);

    await request(app)
      .post("/api/admin/auth/login")
      .send({ email: staff.email, password: replacementPassword })
      .expect(200);
  });

  it("rejects an expired password reset token", async () => {
    const staff = await createStaff("editor");
    const reset = await requestPasswordReset(staff.email, "test");
    expect(reset).not.toBeNull();

    await AdminPasswordResetTokenModel.update(
      { expiresAt: new Date(Date.now() - 1_000) },
      {
        where: {
          adminUserId: staff.user.id,
          usedAt: null,
        },
      },
    );

    await request(app)
      .post("/api/admin/auth/password/reset")
      .send({
        token: reset?.rawToken,
        password: replacementPassword,
      })
      .expect(400);
  });

  it("cleans expired and revoked auth records without deleting active ones", async () => {
    const now = new Date();
    await cleanupExpiredAuthRecords(now);

    const staff = await createStaff("editor");
    const activeSession = await AdminSessionModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`active-session-${randomUUID()}`),
      csrfTokenHash: hashToken(`active-csrf-${randomUUID()}`),
      expiresAt: new Date(now.getTime() + 60_000),
      revokedAt: null,
    });
    const expiredSession = await AdminSessionModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`expired-session-${randomUUID()}`),
      csrfTokenHash: hashToken(`expired-csrf-${randomUUID()}`),
      expiresAt: now,
      revokedAt: null,
    });
    const revokedSession = await AdminSessionModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`revoked-session-${randomUUID()}`),
      csrfTokenHash: hashToken(`revoked-csrf-${randomUUID()}`),
      expiresAt: new Date(now.getTime() + 60_000),
      revokedAt: now,
    });
    const activeResetToken = await AdminPasswordResetTokenModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`active-reset-${randomUUID()}`),
      expiresAt: new Date(now.getTime() + 60_000),
      usedAt: null,
    });
    const expiredResetToken = await AdminPasswordResetTokenModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`expired-reset-${randomUUID()}`),
      expiresAt: now,
      usedAt: null,
    });
    const usedResetToken = await AdminPasswordResetTokenModel.create({
      adminUserId: staff.user.id,
      tokenHash: hashToken(`used-reset-${randomUUID()}`),
      expiresAt: new Date(now.getTime() + 60_000),
      usedAt: now,
    });

    await expect(cleanupExpiredAuthRecords(now)).resolves.toEqual({
      deletedSessions: 2,
      deletedPasswordResetTokens: 2,
      deletedGuests: 0,
      deletedSubscriptionTokens: 0,
      deletedArticleAlerts: 0,
    });

    await expect(
      AdminSessionModel.findByPk(activeSession.id),
    ).resolves.not.toBeNull();
    await expect(
      AdminSessionModel.findByPk(expiredSession.id),
    ).resolves.toBeNull();
    await expect(
      AdminSessionModel.findByPk(revokedSession.id),
    ).resolves.toBeNull();
    await expect(
      AdminPasswordResetTokenModel.findByPk(activeResetToken.id),
    ).resolves.not.toBeNull();
    await expect(
      AdminPasswordResetTokenModel.findByPk(expiredResetToken.id),
    ).resolves.toBeNull();
    await expect(
      AdminPasswordResetTokenModel.findByPk(usedResetToken.id),
    ).resolves.toBeNull();

    await expect(cleanupExpiredAuthRecords(now)).resolves.toEqual({
      deletedSessions: 0,
      deletedPasswordResetTokens: 0,
      deletedGuests: 0,
      deletedSubscriptionTokens: 0,
      deletedArticleAlerts: 0,
    });
  });

  it("rate-limits repeated failed logins", async () => {
    const limitedApp = createApp();
    const email = `rate-limit-${randomUUID()}@example.test`;
    let lastStatus = 0;

    for (let attempt = 0; attempt < 11; attempt += 1) {
      const response = await request(limitedApp)
        .post("/api/admin/auth/login")
        .send({ email, password: "incorrect-password" });
      lastStatus = response.status;
    }

    expect(lastStatus).toBe(429);
  });

  it("rate-limits repeated recovery requests", async () => {
    const limitedApp = createApp();
    const email = `recovery-${randomUUID()}@example.test`;
    let lastStatus = 0;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await request(limitedApp)
        .post("/api/admin/auth/password/forgot")
        .send({ email });
      lastStatus = response.status;
    }

    expect(lastStatus).toBe(429);
  });

  it("creates, validates, accepts, and authenticates an invited administrator", async () => {
    const invitationEmail = `invited-${randomUUID()}@example.test`;
    const rootSession = await login(initialAdmin.email, initialPassword);
    const response = await rootSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", rootSession.csrfToken)
      .send({ email: `  ${invitationEmail.toUpperCase()}  ` })
      .expect(201);

    expect(response.body.data.invitation.email).toBe(invitationEmail);
    expect(response.body.data.message).toMatch(/accepted for delivery/i);
    expect(JSON.stringify(response.body)).not.toContain("token");
    const record = await AdminInvitationModel.findByPk(
      response.body.data.invitation.id as string,
    );
    expect(record?.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(record?.tokenHash).not.toBe(sentMessages.at(-1)?.text);
    expect(record?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 23 * 60 * 60_000);
    expect(sentMessages.at(-1)?.to).toBe(invitationEmail);
    expect(sentMessages.at(-1)?.text).toContain("https://www.middlebeltvoice.test/admin/accept-invitation#token=");
    expect(sentMessages.at(-1)?.text).not.toContain("localhost");

    const rawToken = sentMessages.at(-1)?.text.match(/accept-invitation#token=([A-Za-z0-9_-]+)/)?.[1];
    expect(rawToken).toBeTruthy();
    expect(record?.tokenHash).not.toBe(rawToken);
    await request(app)
      .post("/api/admin/invitations/validate")
      .send({ token: rawToken })
      .expect(200, {
        data: {
          email: invitationEmail,
          expiresAt: record?.expiresAt.toISOString(),
        },
      });

    const staffList = await rootSession.agent.get("/api/admin/staff").expect(200);
    expect(staffList.body.data.administrators[0]).not.toHaveProperty("passwordHash");
    expect(staffList.body.data.invitations[0]).not.toHaveProperty("tokenHash");

    await expect(AdminUserModel.findOne({ where: { email: invitationEmail } })).resolves.toBeNull();
    await request(app)
      .post("/api/admin/invitations/accept")
      .send({ token: rawToken, displayName: "Invited Administrator", password: replacementPassword, confirmPassword: initialPassword })
      .expect(400);
    await request(app)
      .post("/api/admin/invitations/accept")
      .send({ token: rawToken, displayName: "Invited Administrator", password: replacementPassword, confirmPassword: replacementPassword })
      .expect(201);
    const acceptedRecord = await AdminInvitationModel.findByPk(record?.id);
    expect(acceptedRecord?.acceptedAt).not.toBeNull();

    const invitedLogin = await request(app)
      .post("/api/admin/auth/login")
      .send({ email: invitationEmail, password: replacementPassword })
      .expect(200);
    expect(invitedLogin.body.data.user.role.name).toBe("administrator");
    expect(invitedLogin.body.data.permissions).toContain("staff:manage");
    await request(app)
      .post("/api/admin/invitations/accept")
      .send({ token: rawToken, displayName: "Invited Administrator", password: replacementPassword, confirmPassword: replacementPassword })
      .expect(409);
    await request(app)
      .post("/api/admin/auth/login")
      .send({ email: initialAdmin.email, password: initialPassword })
      .expect(200);
  });

  it("enforces invitation authorization and rejects invalid or duplicate requests", async () => {
    const editor = await createStaff("editor");
    const editorSession = await login(editor.email);
    await editorSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", editorSession.csrfToken)
      .send({ email: `blocked-${randomUUID()}@example.test` })
      .expect(403);

    const rootSession = await login(initialAdmin.email, initialPassword);
    await rootSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", rootSession.csrfToken)
      .send({ email: "not-an-email" })
      .expect(400);
    await rootSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", rootSession.csrfToken)
      .send({ email: initialAdmin.email })
      .expect(409);

    const pendingEmail = `pending-${randomUUID()}@example.test`;
    await rootSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", rootSession.csrfToken)
      .send({ email: pendingEmail })
      .expect(201);
    await rootSession.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", rootSession.csrfToken)
      .send({ email: pendingEmail })
      .expect(409);
  });

  it("revokes an invitation when the email provider fails", async () => {
    const invitedEmail = `delivery-failure-${randomUUID()}@example.test`;
    const previous = emailAdapterModule.setEmailAdapter({
      send: async () => { throw new Error("provider unavailable"); },
      close: async () => {},
    });
    try {
      const session = await login(initialAdmin.email, initialPassword);
      const response = await session.agent
        .post("/api/admin/staff/invitations")
        .set("X-CSRF-Token", session.csrfToken)
        .send({ email: invitedEmail })
        .expect(502);
      expect(response.body.error.code).toBe("INVITATION_EMAIL_FAILED");
      const invitation = await AdminInvitationModel.findOne({
        where: { email: invitedEmail },
      });
      expect(invitation?.revokedAt).not.toBeNull();
    } finally {
      if (previous) emailAdapterModule.setEmailAdapter(previous);
    }
  });

  it("rejects expired and revoked invitation tokens", async () => {
    await request(app)
      .post("/api/admin/invitations/validate")
      .send({ token: `invalid-${randomUUID()}` })
      .expect(400);

    const session = await login(initialAdmin.email, initialPassword);
    const expiredEmail = `expired-invite-${randomUUID()}@example.test`;
    const expiredResponse = await session.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", session.csrfToken)
      .send({ email: expiredEmail })
      .expect(201);
    const expiredToken = sentMessages.at(-1)?.text.match(/accept-invitation#token=([A-Za-z0-9_-]+)/)?.[1];
    await AdminInvitationModel.update(
      { expiresAt: new Date(Date.now() - 1_000) },
      { where: { id: expiredResponse.body.data.invitation.id } },
    );
    const expiredValidation = await request(app)
      .post("/api/admin/invitations/validate")
      .send({ token: expiredToken });
    expect(expiredValidation.status).toBe(410);
    expect(expiredValidation.body.error.code).toBe("INVITATION_EXPIRED");

    const revokedEmail = `revoked-invite-${randomUUID()}@example.test`;
    const revokedResponse = await session.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", session.csrfToken)
      .send({ email: revokedEmail })
      .expect(201);
    const revokedToken = sentMessages.at(-1)?.text.match(/accept-invitation#token=([A-Za-z0-9_-]+)/)?.[1];
    await AdminInvitationModel.update(
      { revokedAt: new Date() },
      { where: { id: revokedResponse.body.data.invitation.id } },
    );
    const revokedValidation = await request(app)
      .post("/api/admin/invitations/validate")
      .send({ token: revokedToken });
    expect(revokedValidation.status).toBe(410);
    expect(revokedValidation.body.error.code).toBe("INVITATION_REVOKED");
  });

  it("allows only one account when the same invitation is accepted concurrently", async () => {
    const session = await login(initialAdmin.email, initialPassword);
    const email = `concurrent-invite-${randomUUID()}@example.test`;
    await session.agent
      .post("/api/admin/staff/invitations")
      .set("X-CSRF-Token", session.csrfToken)
      .send({ email })
      .expect(201);
    const token = sentMessages.at(-1)?.text.match(/accept-invitation#token=([A-Za-z0-9_-]+)/)?.[1];
    expect(token).toBeTruthy();

    const accept = () => request(app)
      .post("/api/admin/invitations/accept")
      .send({ token, displayName: "Concurrent Administrator", password: replacementPassword, confirmPassword: replacementPassword });
    const [first, second] = await Promise.all([accept(), accept()]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    expect(await AdminUserModel.count({ where: { email } })).toBe(1);
  });

  it("rate-limits administrator invitation creation", async () => {
    const limitedApp = createApp();
    const limitedAgent = request.agent(limitedApp);
    const loginResponse = await limitedAgent
      .post("/api/admin/auth/login")
      .send({ email: initialAdmin.email, password: initialPassword })
      .expect(200);
    const csrfToken = loginResponse.body.data.csrfToken as string;
    let lastStatus = 0;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await limitedAgent
        .post("/api/admin/staff/invitations")
        .set("X-CSRF-Token", csrfToken)
        .send({ email: `invite-limit-${randomUUID()}@example.test` });
      lastStatus = response.status;
    }

    expect(lastStatus).toBe(429);
  });
});
