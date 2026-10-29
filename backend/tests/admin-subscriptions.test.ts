import { randomUUID } from "node:crypto";
import type { Express } from "express";
import type { Sequelize } from "sequelize";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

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

const describeAdminSubscriptions = testDatabaseUrl ? describe : describe.skip;

function uniqueEmail(): string {
  return `admin-sub-${randomUUID()}@example.test`;
}

describeAdminSubscriptions("admin subscription management", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let service: typeof import("../src/subscriptions/service.js");
  let CategoryModel: typeof import("../src/models/category.js").Category;
  let EmailSubscriptionModel: typeof import("../src/models/email-subscription.js").EmailSubscription;
  let SubscriptionTokenModel: typeof import("../src/models/subscription-token.js").SubscriptionToken;
  let AuditLogModel: typeof import("../src/models/audit-log.js").AuditLog;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let hashPassword: (password: string) => Promise<string>;
  let categoryId: string;
  let adminAgent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    if (!testDatabaseUrl) return;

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
    const serviceModule = await import("../src/subscriptions/service.js");
    const passwordModule = await import("../src/auth/password.js");
    const modelsModule = await import("../src/models/index.js");

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    service = serviceModule;
    CategoryModel = modelsModule.Category;
    EmailSubscriptionModel = modelsModule.EmailSubscription;
    SubscriptionTokenModel = modelsModule.SubscriptionToken;
    AuditLogModel = modelsModule.AuditLog;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    hashPassword = passwordModule.hashPassword;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    const role = await RoleModel.findOne({ where: { name: "administrator" } });

    if (!role) {
      throw new Error("Administrator role was not seeded");
    }

    const admin = await AdminUserModel.create({
      email: `subscriptions-admin-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName: "Subscriptions Admin",
      roleId: role.id,
      isActive: true,
      lastLoginAt: null,
    });

    const category = await CategoryModel.create({
      name: `Subscriptions ${randomUUID().slice(0, 8)}`,
      slug: `subscriptions-${randomUUID().slice(0, 8)}`,
      isActive: true,
    });
    categoryId = category.id;

    app = appModule.createApp({ contentRevalidator: async () => {} });

    adminAgent = request.agent(app);
    const login = await adminAgent
      .post("/api/admin/auth/login")
      .send({ email: admin.email, password: testPassword });
    expect(login.status).toBe(200);
  }, 60_000);

  beforeEach(async () => {
    if (!sequelize) return;
    await SubscriptionTokenModel.destroy({ where: {} });
    await EmailSubscriptionModel.destroy({ where: {} });
    await AuditLogModel.destroy({ where: {} });
  });

  afterAll(async () => {
    if (!sequelize) return;
    const { createMigrator } = await import("../src/database/migrator.js");
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  it("requires an authenticated administrator", async () => {
    await request(app).get("/api/admin/subscriptions").expect(401);
    await request(app).get("/api/admin/subscriptions/summary").expect(401);
    await request(app).get("/api/admin/subscriptions/activity").expect(401);
  });

  it("summarizes and filters persisted subscriptions", async () => {
    const first = await service.subscribe({
      email: uniqueEmail(),
      categoryIds: [categoryId],
    });
    await service.verifySubscription(first.verificationToken);

    await service.subscribe({
      email: uniqueEmail(),
      categoryIds: [categoryId],
    });

    const summary = await adminAgent.get("/api/admin/subscriptions/summary");
    expect(summary.status).toBe(200);
    expect(summary.body.data).toMatchObject({
      total: 2,
      active: 1,
      pending: 1,
      unsubscribed: 0,
    });

    const active = await adminAgent.get(
      "/api/admin/subscriptions?status=active",
    );
    expect(active.status).toBe(200);
    expect(active.body.data).toHaveLength(1);
    expect(active.body.data[0].status).toBe("active");
    expect(active.body.data[0].categories[0].id).toBe(categoryId);
    expect(active.body.data[0].consentAt).toBeTruthy();
    expect(active.body.data[0].verifiedAt).toBeTruthy();
    expect(active.body.meta.total).toBe(1);

    const search = await adminAgent.get(
      `/api/admin/subscriptions?q=${encodeURIComponent(first.subscription.email)}`,
    );
    expect(search.status).toBe(200);
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].email).toBe(first.subscription.email);
  });

  it("records and returns the subscription lifecycle history", async () => {
    const email = uniqueEmail();
    const created = await service.subscribe({
      email,
      categoryIds: [categoryId],
    });
    const verified = await service.verifySubscription(
      created.verificationToken,
    );
    await service.updatePreferences({
      rawToken: verified.manageToken,
      categoryIds: [categoryId],
    });

    const history = await adminAgent.get(
      `/api/admin/subscriptions/${created.subscription.id}/history`,
    );

    expect(history.status).toBe(200);
    const actions = history.body.data.map(
      (event: { action: string }) => event.action,
    );
    expect(actions).toContain("subscription.requested");
    expect(actions).toContain("subscription.verified");
    expect(actions).toContain("subscription.preferences_updated");

    const serialized = JSON.stringify(history.body);
    expect(serialized).not.toContain(email);
    expect(serialized).not.toContain("tokenHash");
  });

  it("returns masked recent subscription activity", async () => {
    const email = uniqueEmail();
    const created = await service.subscribe({
      email,
      categoryIds: [categoryId],
    });
    await service.verifySubscription(created.verificationToken);

    const response = await adminAgent.get(
      "/api/admin/subscriptions/activity?limit=10",
    );
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);

    const actions = response.body.data.map(
      (event: { action: string }) => event.action,
    );
    expect(actions).toContain("subscription.requested");
    expect(actions).toContain("subscription.verified");

    const [local = "", domain = ""] = email.split("@");
    const maskedEmail = `${local.slice(0, 2)}***@${domain}`;
    expect(
      response.body.data.some(
        (event: { email: string | null }) => event.email === maskedEmail,
      ),
    ).toBe(true);

    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain(email);
    expect(serialized).not.toContain("tokenHash");

    await adminAgent
      .get("/api/admin/subscriptions/activity?limit=21")
      .expect(400);
  });

  it("restricts recent subscription activity to subscription readers", async () => {
    const role = await RoleModel.findOne({ where: { name: "editor" } });

    if (!role) {
      throw new Error("Editor role was not seeded");
    }

    const editor = await AdminUserModel.create({
      email: `subscriptions-editor-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName: "Subscriptions Editor",
      roleId: role.id,
      isActive: true,
      lastLoginAt: null,
    });
    const editorAgent = request.agent(app);
    const login = await editorAgent
      .post("/api/admin/auth/login")
      .send({ email: editor.email, password: testPassword });
    expect(login.status).toBe(200);

    await editorAgent.get("/api/admin/subscriptions/activity").expect(403);
  });

  it("validates malformed subscription ids", async () => {
    const malformed = await adminAgent.get(
      "/api/admin/subscriptions/not-a-uuid/history",
    );
    expect(malformed.status).toBe(400);

    const missing = await adminAgent.get(
      `/api/admin/subscriptions/${randomUUID()}/history`,
    );
    expect(missing.status).toBe(404);
  });
});
