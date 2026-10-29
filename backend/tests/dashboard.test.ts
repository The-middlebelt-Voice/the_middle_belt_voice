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

const describeDashboard = testDatabaseUrl ? describe : describe.skip;

describeDashboard("advanced admin dashboard", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let ArticleModel: typeof import("../src/models/article.js").Article;
  let MagazineModel: typeof import("../src/models/magazine-edition.js").MagazineEdition;
  let MediaAssetModel: typeof import("../src/models/media-asset.js").MediaAsset;
  let CategoryModel: typeof import("../src/models/category.js").Category;
  let CommentModel: typeof import("../src/models/comment.js").Comment;
  let AuditLogModel: typeof import("../src/models/audit-log.js").AuditLog;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let hashPassword: (password: string) => Promise<string>;
  let categoryId: string;
  let editorId: string;
  let editorAgent: ReturnType<typeof request.agent>;
  let moderatorAgent: ReturnType<typeof request.agent>;

  async function createArticle(
    overrides: {
      status?: "draft" | "review" | "scheduled" | "published";
      scheduledFor?: Date | null;
      featuredMediaId?: string | null;
    } = {},
  ) {
    const suffix = randomUUID().slice(0, 8);
    const status = overrides.status ?? "draft";

    return ArticleModel.create({
      title: `Dashboard article ${suffix}`,
      slug: `dashboard-article-${suffix}`,
      excerpt: "Dashboard test article.",
      body: "<p>Dashboard test body.</p>",
      format: "news",
      status,
      categoryId,
      publishedAt: status === "published" ? new Date() : null,
      scheduledFor: overrides.scheduledFor ?? null,
      featuredMediaId: overrides.featuredMediaId ?? null,
    });
  }

  async function createPrivateImage() {
    return MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `dashboard/${randomUUID()}.jpg`,
      originalName: "dashboard.jpg",
      mimeType: "image/jpeg",
      byteSize: "1024",
      kind: "image",
      visibility: "private",
    });
  }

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
    const passwordModule = await import("../src/auth/password.js");
    const modelsModule = await import("../src/models/index.js");

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    ArticleModel = modelsModule.Article;
    MagazineModel = modelsModule.MagazineEdition;
    MediaAssetModel = modelsModule.MediaAsset;
    CategoryModel = modelsModule.Category;
    CommentModel = modelsModule.Comment;
    AuditLogModel = modelsModule.AuditLog;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    hashPassword = passwordModule.hashPassword;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    const [editorRole, moderatorRole] = await Promise.all([
      RoleModel.findOne({ where: { name: "editor" } }),
      RoleModel.findOne({ where: { name: "moderator" } }),
    ]);

    if (!editorRole || !moderatorRole) {
      throw new Error("Required dashboard roles were not seeded");
    }

    const editor = await AdminUserModel.create({
      email: `dashboard-editor-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName: "Dashboard Editor",
      roleId: editorRole.id,
      isActive: true,
      lastLoginAt: null,
    });
    editorId = editor.id;

    const moderator = await AdminUserModel.create({
      email: `dashboard-moderator-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName: "Dashboard Moderator",
      roleId: moderatorRole.id,
      isActive: true,
      lastLoginAt: null,
    });

    const category = await CategoryModel.create({
      name: `Dashboard ${randomUUID().slice(0, 8)}`,
      slug: `dashboard-${randomUUID().slice(0, 8)}`,
      isActive: true,
    });
    categoryId = category.id;

    app = appModule.createApp({ contentRevalidator: async () => {} });

    editorAgent = request.agent(app);
    const editorLogin = await editorAgent
      .post("/api/admin/auth/login")
      .send({ email: editor.email, password: testPassword });
    expect(editorLogin.status).toBe(200);

    moderatorAgent = request.agent(app);
    const moderatorLogin = await moderatorAgent
      .post("/api/admin/auth/login")
      .send({ email: moderator.email, password: testPassword });
    expect(moderatorLogin.status).toBe(200);
  }, 60_000);

  beforeEach(async () => {
    if (!sequelize) return;

    await CommentModel.destroy({ where: {}, force: true });
    await AuditLogModel.destroy({ where: {} });
    await ArticleModel.destroy({ where: {}, force: true });
    await MagazineModel.destroy({ where: {}, force: true });
    await MediaAssetModel.destroy({ where: {} });
  });

  afterAll(async () => {
    if (!sequelize) return;
    const { createMigrator } = await import("../src/database/migrator.js");
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  it("requires an authenticated administrator and validates limits", async () => {
    await request(app).get("/api/admin/dashboard/activity").expect(401);
    await request(app).get("/api/admin/dashboard/operations").expect(401);

    const invalid = await editorAgent.get(
      "/api/admin/dashboard/activity?limit=100",
    );
    expect(invalid.status).toBe(400);
  });

  it("returns only activity permitted for the current role", async () => {
    const article = await createArticle({ status: "published" });

    await AuditLogModel.bulkCreate([
      {
        actorId: editorId,
        action: "article.published",
        entityType: "article",
        entityId: article.id,
        metadata: { title: article.title },
      },
      {
        actorId: editorId,
        action: "subscription.requested",
        entityType: "subscription",
        entityId: randomUUID(),
        metadata: { email: "private-subscriber@example.test" },
      },
      {
        actorId: editorId,
        action: "conversation.replied",
        entityType: "conversation",
        entityId: randomUUID(),
        metadata: { message: "private reply" },
      },
      {
        actorId: editorId,
        action: "comment.approved",
        entityType: "comment",
        entityId: randomUUID(),
        metadata: {
          articleId: article.id,
          previousStatus: "pending",
          body: "private comment body",
        },
      },
    ]);

    const editorActivity = await editorAgent.get(
      "/api/admin/dashboard/activity?limit=30",
    );
    expect(editorActivity.status).toBe(200);
    expect(editorActivity.body.data.items).toHaveLength(1);
    expect(editorActivity.body.data.items[0]).toMatchObject({
      action: "article.published",
      category: "content",
      title: "Article published",
      description: article.title,
    });
    expect(editorActivity.body.data.items[0].href).toBe(
      `/admin/content/articles/${article.id}/edit`,
    );

    const moderatorActivity = await moderatorAgent.get(
      "/api/admin/dashboard/activity?limit=30",
    );
    expect(moderatorActivity.status).toBe(200);
    expect(
      moderatorActivity.body.data.items
        .map((item: { category: string }) => item.category)
        .sort(),
    ).toEqual(["comments", "messages"]);
    expect(
      moderatorActivity.body.data.items.some(
        (item: { action: string }) => item.action === "comment.approved",
      ),
    ).toBe(true);
    expect(
      moderatorActivity.body.data.items.some(
        (item: { action: string }) => item.action === "conversation.replied",
      ),
    ).toBe(true);
    expect(JSON.stringify(moderatorActivity.body)).not.toContain(
      "private-subscriber@example.test",
    );
    expect(JSON.stringify(moderatorActivity.body)).not.toContain(
      "private comment body",
    );
    expect(JSON.stringify(moderatorActivity.body)).not.toContain(
      "private reply",
    );
  });

  it("merges comment submissions with persisted moderation events", async () => {
    const article = await createArticle({ status: "published" });
    const comment = await CommentModel.create({
      articleId: article.id,
      authorName: "A Reader",
      body: "This body must not appear in the activity feed.",
      status: "pending",
    });

    const response = await moderatorAgent.get(
      "/api/admin/dashboard/activity?limit=1",
    );

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).toMatchObject({
      action: "comment.submitted",
      category: "comments",
      title: "Comment submitted",
      description: article.title,
      actor: {
        id: null,
        displayName: "A Reader",
        kind: "reader",
      },
    });
    expect(
      new Date(response.body.data.items[0].occurredAt).getTime(),
    ).toBe(comment.createdAt.getTime());
    expect(JSON.stringify(response.body)).not.toContain(
      "This body must not appear",
    );
  });

  it("summarizes permission-scoped editorial operations", async () => {
    const privateImage = await createPrivateImage();

    await Promise.all([
      createArticle({ status: "draft" }),
      createArticle({ status: "review" }),
      createArticle({
        status: "scheduled",
        scheduledFor: new Date(Date.now() + 60 * 60 * 1000),
      }),
      createArticle({
        status: "scheduled",
        scheduledFor: new Date(Date.now() - 60 * 60 * 1000),
      }),
      createArticle({
        status: "published",
        featuredMediaId: privateImage.id,
      }),
    ]);

    const magazineFile = await MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `dashboard/${randomUUID()}.pdf`,
      originalName: "dashboard-magazine.pdf",
      mimeType: "application/pdf",
      byteSize: "1024",
      kind: "document",
      visibility: "private",
    });
    const magazineCover = await createPrivateImage();

    await MagazineModel.create({
      title: `Private cover magazine ${randomUUID().slice(0, 8)}`,
      slug: `private-cover-magazine-${randomUUID().slice(0, 8)}`,
      status: "published",
      publishedAt: new Date(),
      fileMediaId: magazineFile.id,
      coverMediaId: magazineCover.id,
    });

    await MagazineModel.create({
      title: `Draft magazine ${randomUUID().slice(0, 8)}`,
      slug: `draft-magazine-${randomUUID().slice(0, 8)}`,
      status: "draft",
    });

    await CommentModel.create({
      articleId: (
        await createArticle({ status: "published" })
      ).id,
      authorName: "Pending Reader",
      body: "A pending comment.",
      status: "pending",
    });

    const editorOperations = await editorAgent.get(
      "/api/admin/dashboard/operations",
    );
    expect(editorOperations.status).toBe(200);
    expect(editorOperations.body.data.drafts).toMatchObject({
      total: 3,
      articles: 1,
      articlesInReview: 1,
      magazines: 1,
      href: "/admin/content/articles",
    });
    expect(editorOperations.body.data.scheduled).toMatchObject({
      total: 1,
      overdue: 1,
    });
    expect(editorOperations.body.data.scheduled.nextScheduledAt).toEqual(
      expect.any(String),
    );
    expect(editorOperations.body.data.comments).toBeNull();
    expect(editorOperations.body.data.media.total).toBeGreaterThanOrEqual(2);
    expect(
      editorOperations.body.data.media.items.some(
        (item: { contentType: string; issue: string }) =>
          item.contentType === "article" &&
          item.issue.includes("not public"),
      ),
    ).toBe(true);
    expect(
      editorOperations.body.data.media.items.some(
        (item: { contentType: string; issue: string }) =>
          item.contentType === "magazine" &&
          item.issue.includes("cover is not public"),
      ),
    ).toBe(true);
    expect(editorOperations.body.data.backgroundJobs.supported).toBe(false);

    const moderatorOperations = await moderatorAgent.get(
      "/api/admin/dashboard/operations",
    );
    expect(moderatorOperations.status).toBe(200);
    expect(moderatorOperations.body.data).toMatchObject({
      drafts: null,
      scheduled: null,
      comments: {
        pending: 1,
        href: "/admin/comments",
      },
      media: null,
      backgroundJobs: null,
    });
  });
});
