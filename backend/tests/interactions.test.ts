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

const describeInteractions = testDatabaseUrl ? describe : describe.skip;

function guestToken(response: request.Response): string | undefined {
  const cookies = response.headers["set-cookie"] as unknown;

  if (!Array.isArray(cookies)) {
    return undefined;
  }

  for (const cookie of cookies) {
    const match = /^mbv_guest=([^;]+)/.exec(String(cookie));

    if (match) {
      return decodeURIComponent(match[1] ?? "");
    }
  }

  return undefined;
}

describeInteractions("article likes and reader comments", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let ArticleModel: typeof import("../src/models/article.js").Article;
  let CategoryModel: typeof import("../src/models/category.js").Category;
  let CommentModel: typeof import("../src/models/comment.js").Comment;
  let GuestModel: typeof import("../src/models/guest.js").Guest;
  let GuestLikeModel: typeof import("../src/models/guest-like.js").GuestLike;
  let AuditLogModel: typeof import("../src/models/audit-log.js").AuditLog;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let hashPassword: (password: string) => Promise<string>;
  let categoryId: string;
  let editorLogin: { agent: ReturnType<typeof request.agent>; csrf: string };
  let moderatorLogin: {
    agent: ReturnType<typeof request.agent>;
    csrf: string;
  };

  async function login(email: string) {
    const agent = request.agent(app);
    const response = await agent
      .post("/api/admin/auth/login")
      .send({ email, password: testPassword });

    expect(response.status).toBe(200);

    return {
      agent,
      csrf: response.body.data.csrfToken as string,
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

  async function createArticle(status: "draft" | "published" = "published") {
    const suffix = randomUUID().slice(0, 8);

    return ArticleModel.create({
      title: `Interaction article ${suffix}`,
      slug: `interaction-article-${suffix}`,
      excerpt: "Reader interaction test article.",
      body: "<p>Article body for reader interaction tests.</p>",
      format: "news",
      status,
      categoryId,
      publishedAt: status === "published" ? new Date() : null,
      archivedAt: null,
    });
  }

  async function submitComment(
    agent: ReturnType<typeof request.agent>,
    slug: string,
    overrides: Record<string, unknown> = {},
  ) {
    return agent.post(`/api/articles/${slug}/comments`).send({
      authorName: "Reader One",
      body: `A thoughtful comment ${randomUUID()}`,
      ...overrides,
    });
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
    const passwordModule = await import("../src/auth/password.js");
    const modelsModule = await import("../src/models/index.js");

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    ArticleModel = modelsModule.Article;
    CategoryModel = modelsModule.Category;
    CommentModel = modelsModule.Comment;
    GuestModel = modelsModule.Guest;
    GuestLikeModel = modelsModule.GuestLike;
    AuditLogModel = modelsModule.AuditLog;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    hashPassword = passwordModule.hashPassword;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    const editor = await createStaff("editor", "Interactions Editor");
    const moderator = await createStaff(
      "moderator",
      "Interactions Moderator",
    );
    const category = await CategoryModel.create({
      name: `Interactions ${randomUUID().slice(0, 8)}`,
      slug: `interactions-${randomUUID().slice(0, 8)}`,
      isActive: true,
    });

    categoryId = category.id;
    app = appModule.createApp({
      contentRevalidator: async () => {},
    });
    editorLogin = await login(editor.email);
    moderatorLogin = await login(moderator.email);
  }, 60_000);

  beforeEach(async () => {
    if (!sequelize) {
      return;
    }

    await CommentModel.destroy({ where: {} });
    await GuestLikeModel.destroy({ where: {} });
    await GuestModel.destroy({ where: {} });
  });

  afterAll(async () => {
    if (!sequelize) {
      return;
    }

    const { createMigrator } = await import(
      "../src/database/migrator.js"
    );
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  it("issues an anonymous guest identity and keeps likes idempotent", async () => {
    const article = await createArticle();
    const reader = request.agent(app);

    const firstLike = await reader.post(
      `/api/articles/${article.slug}/likes`,
    );
    expect(firstLike.status).toBe(200);
    expect(firstLike.body.data).toEqual({ count: 1, liked: true });

    const rawToken = guestToken(firstLike);
    expect(rawToken).toBeTruthy();
    expect(
      String(firstLike.headers["set-cookie"]).toLowerCase(),
    ).toContain("httponly");

    const guest = await GuestModel.findOne();
    expect(guest).not.toBeNull();
    const { hashToken } = await import("../src/auth/tokens.js");
    expect(guest?.tokenHash).toBe(hashToken(rawToken!));
    expect(JSON.stringify(firstLike.body)).not.toContain(rawToken!);

    const duplicateLike = await reader.post(
      `/api/articles/${article.slug}/likes`,
    );
    expect(duplicateLike.status).toBe(200);
    expect(duplicateLike.body.data).toEqual({ count: 1, liked: true });
    expect(await GuestLikeModel.count()).toBe(1);

    const secondReader = request.agent(app);
    const secondLike = await secondReader.post(
      `/api/articles/${article.slug}/likes`,
    );
    expect(secondLike.status).toBe(200);
    expect(secondLike.body.data).toEqual({ count: 2, liked: true });

    const state = await reader.get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(state.status).toBe(200);
    expect(state.body.data.likes).toEqual({ count: 2, liked: true });
    expect(state.body.data.comments.items).toEqual([]);

    const anonymousState = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(anonymousState.status).toBe(200);
    expect(anonymousState.body.data.likes).toEqual({
      count: 2,
      liked: false,
    });
    expect(anonymousState.headers["set-cookie"]).toBeUndefined();

    const removed = await secondReader.delete(
      `/api/articles/${article.slug}/likes`,
    );
    expect(removed.body.data).toEqual({ count: 1, liked: false });

    const duplicateRemoval = await secondReader.delete(
      `/api/articles/${article.slug}/likes`,
    );
    expect(duplicateRemoval.body.data).toEqual({
      count: 1,
      liked: false,
    });

    const concurrentReader = request.agent(app);
    const seededLike = await concurrentReader.post(
      `/api/articles/${article.slug}/likes`,
    );
    expect(seededLike.body.data.count).toBe(2);

    const concurrentLikes = await Promise.all(
      Array.from({ length: 5 }, () =>
        concurrentReader.post(`/api/articles/${article.slug}/likes`),
      ),
    );
    expect(concurrentLikes.every((result) => result.status === 200)).toBe(
      true,
    );
    expect(concurrentLikes.every((result) => result.body.data.count === 2)).toBe(
      true,
    );
    expect(await GuestLikeModel.count()).toBe(2);

    const draft = await createArticle("draft");
    const draftLike = await request(app).post(
      `/api/articles/${draft.slug}/likes`,
    );
    expect(draftLike.status).toBe(404);
    expect(draftLike.headers["set-cookie"]).toBeUndefined();
  });

  it("shares one like identity across tabs before a cookie exists", async () => {
    const article = await createArticle();
    const visitorId = randomUUID();
    const firstTab = request(app);
    const secondTab = request(app);

    const [firstClick, secondClick] = await Promise.all([
      firstTab
        .post(`/api/articles/${article.slug}/likes`)
        .set("X-MBV-Visitor", visitorId),
      secondTab
        .post(`/api/articles/${article.slug}/likes`)
        .set("X-MBV-Visitor", visitorId),
    ]);

    expect(firstClick.status).toBe(200);
    expect(secondClick.status).toBe(200);
    expect(firstClick.body.data).toEqual({ count: 1, liked: true });
    expect(secondClick.body.data).toEqual({ count: 1, liked: true });
    expect(await GuestModel.count()).toBe(1);
    expect(await GuestLikeModel.count()).toBe(1);

    const refreshedTab = await request(app)
      .post(`/api/articles/${article.slug}/likes`)
      .set("X-MBV-Visitor", visitorId);
    expect(refreshedTab.body.data).toEqual({ count: 1, liked: true });
    expect(await GuestLikeModel.count()).toBe(1);

    const state = await request(app)
      .get(`/api/articles/${article.slug}/interactions`)
      .set("X-MBV-Visitor", visitorId);
    expect(state.body.data.likes).toEqual({ count: 1, liked: true });

    const differentVisitor = await request(app)
      .post(`/api/articles/${article.slug}/likes`)
      .set("X-MBV-Visitor", randomUUID());
    expect(differentVisitor.body.data).toEqual({ count: 2, liked: true });
    expect(await GuestModel.count()).toBe(2);
  });

  it("removes expired guest identities during retention cleanup", async () => {
    const now = new Date();
    const expiredTokenHash = randomUUID().replace(/-/g, "").repeat(2).slice(0, 64);
    const activeTokenHash = randomUUID().replace(/-/g, "").repeat(2).slice(0, 64);
    const expiredGuest = await GuestModel.create({
      tokenHash: expiredTokenHash,
      expiresAt: new Date(now.getTime() - 1_000),
      lastSeenAt: null,
    });
    const activeGuest = await GuestModel.create({
      tokenHash: activeTokenHash,
      expiresAt: new Date(now.getTime() + 60_000),
      lastSeenAt: now,
    });
    const { cleanupExpiredAuthRecords } = await import(
      "../src/auth/cleanup-service.js"
    );

    const result = await cleanupExpiredAuthRecords(now);

    expect(result.deletedGuests).toBe(1);
    await expect(GuestModel.findByPk(expiredGuest.id)).resolves.toBeNull();
    await expect(GuestModel.findByPk(activeGuest.id)).resolves.not.toBeNull();
  });

  it("validates comments, blocks honeypots, and stores XSS safely as text", async () => {
    const article = await createArticle();
    const reader = request.agent(app);

    const blankName = await submitComment(reader, article.slug, {
      authorName: "   ",
    });
    expect(blankName.status).toBe(400);
    expect(blankName.body.error.code).toBe("VALIDATION_ERROR");

    const oversized = await submitComment(reader, article.slug, {
      body: "x".repeat(5001),
    });
    expect(oversized.status).toBe(400);

    const honeypot = await submitComment(reader, article.slug, {
      website: "https://spam.example",
    });
    expect(honeypot.status).toBe(202);
    expect(await CommentModel.count()).toBe(0);
    expect(await GuestModel.count()).toBe(0);

    const payload =
      '<script>alert("xss")</script><img src=x onerror="alert(1)">';
    const unsafeText = await submitComment(reader, article.slug, {
      authorName: "  Reader XSS  ",
      body: payload,
    });
    expect(unsafeText.status).toBe(201);
    expect(unsafeText.body.data.status).toBe("approved");
    expect(unsafeText.body.data.message).toBe(
      "Your comment has been published.",
    );
    expect(unsafeText.body.data.comment).toMatchObject({
      authorName: "Reader XSS",
      body: payload,
    });
    expect(unsafeText.body.data.comment).not.toHaveProperty("status");
    expect(unsafeText.body.data.comment).not.toHaveProperty("guestId");

    const stored = await CommentModel.findOne();
    expect(stored?.body).toBe(payload);
    expect(stored?.authorName).toBe("Reader XSS");
    expect(stored?.status).toBe("approved");

    const publicState = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicState.body.data.comments.meta.total).toBe(1);
    expect(publicState.body.data.comments.items[0]).toMatchObject({
      id: unsafeText.body.data.comment.id,
      authorName: "Reader XSS",
      body: payload,
    });
    expect(JSON.stringify(publicState.body)).not.toContain("Guest");
    expect(JSON.stringify(publicState.body)).not.toContain("guestId");
  });

  it("publishes new comments immediately and lets moderators hide and unhide them", async () => {
    const article = await createArticle();
    const firstReader = request.agent(app);
    const secondReader = request.agent(app);

    const first = await submitComment(firstReader, article.slug, {
      authorName: "First Reader",
      body: "First public comment.",
    });
    expect(first.status).toBe(201);
    expect(first.body.data.status).toBe("approved");
    expect(first.body.data.comment).toMatchObject({
      authorName: "First Reader",
      body: "First public comment.",
    });

    const second = await submitComment(secondReader, article.slug, {
      authorName: "Second Reader",
      body: "Second public comment.",
    });
    expect(second.status).toBe(201);
    expect(second.body.data.status).toBe("approved");

    const publicBeforeModeration = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicBeforeModeration.body.data.comments.meta.total).toBe(2);
    expect(
      publicBeforeModeration.body.data.comments.items.map(
        (comment: { id: string }) => comment.id,
      ),
    ).toEqual([first.body.data.comment.id, second.body.data.comment.id]);

    await request(app).get("/api/admin/comments").expect(401);

    const editorList = await editorLogin.agent.get("/api/admin/comments");
    expect(editorList.status).toBe(403);

    const moderatorList = await moderatorLogin.agent.get(
      "/api/admin/comments",
    );
    expect(moderatorList.status).toBe(200);
    expect(moderatorList.body.data).toHaveLength(2);
    expect(
      moderatorList.body.data.every(
        (comment: { visibility: string }) =>
          comment.visibility === "visible",
      ),
    ).toBe(true);
    expect(JSON.stringify(moderatorList.body)).not.toContain("guestId");
    expect(JSON.stringify(moderatorList.body)).not.toContain("tokenHash");

    const missingCsrf = await moderatorLogin.agent
      .patch(`/api/admin/comments/${first.body.data.id}`)
      .send({ status: "rejected" });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe("INVALID_CSRF_TOKEN");

    const hidden = await moderatorLogin.agent
      .patch(`/api/admin/comments/${first.body.data.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({
        status: "rejected",
        note: "Hidden pending review.",
      });
    expect(hidden.status).toBe(200);
    expect(hidden.body.data.status).toBe("rejected");
    expect(hidden.body.data.visibility).toBe("hidden");
    expect(hidden.body.data.moderationNote).toBe("Hidden pending review.");
    expect(hidden.body.data.moderatedBy.displayName).toBe(
      "Interactions Moderator",
    );

    const publicWhileHidden = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicWhileHidden.body.data.comments.meta.total).toBe(1);
    expect(publicWhileHidden.body.data.comments.items[0].id).toBe(
      second.body.data.comment.id,
    );

    const hiddenInAdmin = await moderatorLogin.agent.get(
      "/api/admin/comments?status=rejected",
    );
    expect(hiddenInAdmin.status).toBe(200);
    expect(hiddenInAdmin.body.data).toHaveLength(1);
    expect(hiddenInAdmin.body.data[0]).toMatchObject({
      id: first.body.data.comment.id,
      authorName: "First Reader",
      body: "First public comment.",
      status: "rejected",
      visibility: "hidden",
      createdAt: first.body.data.comment.createdAt,
    });

    const unhidden = await moderatorLogin.agent
      .patch(`/api/admin/comments/${first.body.data.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ status: "approved" });
    expect(unhidden.status).toBe(200);
    expect(unhidden.body.data.status).toBe("approved");
    expect(unhidden.body.data.visibility).toBe("visible");
    expect(unhidden.body.data.createdAt).toBe(
      first.body.data.comment.createdAt,
    );
    expect(unhidden.body.data.authorName).toBe("First Reader");
    expect(unhidden.body.data.body).toBe("First public comment.");

    const publicAfterUnhide = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicAfterUnhide.body.data.comments.meta.total).toBe(2);
    expect(
      publicAfterUnhide.body.data.comments.items.map(
        (comment: { id: string }) => comment.id,
      ),
    ).toEqual([first.body.data.comment.id, second.body.data.comment.id]);

    const markedSpam = await moderatorLogin.agent
      .patch(`/api/admin/comments/${second.body.data.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ status: "spam", note: "Repeated promotional content." });
    expect(markedSpam.status).toBe(200);
    expect(markedSpam.body.data.status).toBe("spam");
    expect(markedSpam.body.data.visibility).toBe("hidden");

    const publicAfterSpam = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicAfterSpam.body.data.comments.meta.total).toBe(1);
    expect(publicAfterSpam.body.data.comments.items[0]).toMatchObject({
      id: first.body.data.comment.id,
      authorName: "First Reader",
      body: "First public comment.",
    });
    expect(publicAfterSpam.body.data.comments.items[0]).not.toHaveProperty(
      "status",
    );
    expect(publicAfterSpam.body.data.comments.items[0]).not.toHaveProperty(
      "moderationNote",
    );
    expect(publicAfterSpam.body.data.comments.items[0]).not.toHaveProperty(
      "moderatedBy",
    );

    const audit = await AuditLogModel.findOne({
      where: {
        action: "comment.approved",
        entityId: first.body.data.id,
      },
    });
    expect(audit).not.toBeNull();
    expect(audit?.actorId).toBeTruthy();
    expect(JSON.stringify(audit?.metadata)).not.toContain(
      "First public comment.",
    );
  });

  it("rejects duplicate comments from the same guest", async () => {
    const article = await createArticle();
    const reader = request.agent(app);
    const body = "This exact comment should only be accepted once.";

    const accepted = await submitComment(reader, article.slug, { body });
    expect(accepted.status).toBe(201);

    const duplicate = await submitComment(reader, article.slug, { body });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("DUPLICATE_COMMENT");
    expect(await CommentModel.count()).toBe(1);
  });

  it("allows moderators to delete comments and records an audit event", async () => {
    const article = await createArticle();
    const reader = request.agent(app);
    const submitted = await submitComment(reader, article.slug);

    expect(submitted.status).toBe(201);
    expect(guestToken(submitted)).toBeTruthy();

    const moderated = await moderatorLogin.agent
      .patch(`/api/admin/comments/${submitted.body.data.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ status: "approved" });
    expect(moderated.status).toBe(200);

    const deleteWithoutCsrf = await moderatorLogin.agent.delete(
      `/api/admin/comments/${submitted.body.data.id}`,
    );
    expect(deleteWithoutCsrf.status).toBe(403);

    const deleted = await moderatorLogin.agent
      .delete(`/api/admin/comments/${submitted.body.data.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf);
    expect(deleted.status).toBe(204);
    expect(await CommentModel.count()).toBe(0);

    const publicState = await request(app).get(
      `/api/articles/${article.slug}/interactions`,
    );
    expect(publicState.body.data.comments.meta.total).toBe(0);

    const audit = await AuditLogModel.findOne({
      where: {
        action: "comment.deleted",
        entityId: submitted.body.data.id,
      },
    });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit?.metadata)).not.toContain("Reader One");
  });

  it("rate-limits repeated comment submissions", async () => {
    const article = await createArticle();
    const reader = request.agent(app);
    const statuses: number[] = [];

    for (let index = 0; index < 15; index += 1) {
      const response = await submitComment(reader, article.slug, {
        body: `Rate limit probe ${index} ${randomUUID()}`,
      });
      statuses.push(response.status);

      if (response.status === 429) {
        expect(response.body.error.code).toBe("RATE_LIMITED");
      }
    }

    expect(statuses).toContain(429);
    expect(statuses).toContain(201);
  });
});
