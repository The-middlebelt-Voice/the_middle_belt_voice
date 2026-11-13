import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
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
import type { AdminUser } from "../src/models/admin-user.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const testPassword = "CorrectHorseBattery1";
const revalidationCalls: string[][] = [];

if (testDatabaseUrl) {
  const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");

  if (!databaseName.toLowerCase().includes("test")) {
    throw new Error(
      "TEST_DATABASE_URL must point to a database whose name contains 'test'",
    );
  }
}

const describeContent = testDatabaseUrl ? describe : describe.skip;

describeContent("editorial content management", () => {
  let app: Express;
  let sequelize: Sequelize;
  let adminLogin: { agent: ReturnType<typeof request.agent>; csrf: string };
  let editorLogin: { agent: ReturnType<typeof request.agent>; csrf: string };
  let moderatorLogin: {
    agent: ReturnType<typeof request.agent>;
    csrf: string;
  };
  let administrator: AdminUser;
  let AdminUserModel: typeof AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let AuditLogModel: typeof import("../src/models/audit-log.js").AuditLog;
  let ArticleModel: typeof import("../src/models/article.js").Article;
  let MediaAssetModel: typeof import("../src/models/media-asset.js").MediaAsset;
  let MagazineEditionModel: typeof import("../src/models/magazine-edition.js").MagazineEdition;
  let closeDatabase: () => Promise<void>;
  let publishDueScheduledArticles: typeof import("../src/content/scheduled-publication.js").publishDueScheduledArticles;
  let hashPassword: (password: string) => Promise<string>;

  function unique(prefix: string): string {
    return `${prefix}-${randomUUID().slice(0, 8)}`;
  }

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

  async function createCategory(
    overrides: {
      name?: string;
      slug?: string;
      sortOrder?: number;
      description?: string | null;
    } = {},
  ) {
    const suffix = randomUUID().slice(0, 8);
    const response = await adminLogin.agent
      .post("/api/admin/categories")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        name: overrides.name ?? `Category ${suffix}`,
        slug: overrides.slug ?? `category-${suffix}`,
        description: overrides.description ?? null,
        ...(overrides.sortOrder === undefined
          ? {}
          : { sortOrder: overrides.sortOrder }),
      });

    expect(response.status).toBe(201);
    return response.body.data as {
      id: string;
      name: string;
      slug: string;
      sortOrder: number;
      isActive: boolean;
    };
  }

  async function createArticle(
    categoryId: string,
    overrides: Record<string, unknown> = {},
  ) {
    const suffix = randomUUID().slice(0, 8);
    const response = await adminLogin.agent
      .post("/api/admin/articles")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: `Article ${suffix}`,
        slug: `article-${suffix}`,
        excerpt: "A concise summary.",
        body: "<p>Initial article body.</p>",
        format: "news",
        categoryId,
        tags: ["Middle Belt"],
        sourceReferences: [],
        ...overrides,
      });

    expect(response.status).toBe(201);
    return response.body.data as {
      id: string;
      title: string;
      slug: string;
      status: string;
      body: string;
      tags: Array<{ id: string; name: string; slug: string }>;
      publishedAt: string | null;
      scheduledFor: string | null;
    };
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
    const authServiceModule = await import(
      "../src/auth/admin-auth-service.js"
    );
    const passwordModule = await import("../src/auth/password.js");
    const modelsModule = await import("../src/models/index.js");
    const scheduledModule = await import(
      "../src/content/scheduled-publication.js"
    );

    sequelize = databaseModule.getSequelize();
    closeDatabase = databaseModule.closeDatabase;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    AuditLogModel = modelsModule.AuditLog;
    ArticleModel = modelsModule.Article;
    MediaAssetModel = modelsModule.MediaAsset;
    MagazineEditionModel = modelsModule.MagazineEdition;
    publishDueScheduledArticles =
      scheduledModule.publishDueScheduledArticles;
    hashPassword = passwordModule.hashPassword;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    administrator = await authServiceModule.createInitialAdministrator({
      email: "content-admin@example.test",
      displayName: "Content Administrator",
      password: testPassword,
    });
    const editor = await createStaff("editor", "Content Editor");
    const moderator = await createStaff("moderator", "Content Moderator");

    app = appModule.createApp({
      contentRevalidator: async (tags) => {
        revalidationCalls.push(tags);
      },
    });

    expect(administrator.role?.name).toBe("administrator");
    adminLogin = await login(administrator.email);
    editorLogin = await login(editor.email);
    moderatorLogin = await login(moderator.email);
  }, 60_000);

  beforeEach(() => {
    revalidationCalls.length = 0;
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

  it("protects editorial administration and enforces content permissions", async () => {
    await request(app).get("/api/admin/articles").expect(401);
    await request(app).get("/api/admin/categories").expect(401);

    const moderatorList = await moderatorLogin.agent.get(
      "/api/admin/articles",
    );
    expect(moderatorList.status).toBe(403);
    expect(moderatorList.body.error.code).toBe("FORBIDDEN");

    const moderatorCategory = await moderatorLogin.agent
      .post("/api/admin/categories")
      .set("X-CSRF-Token", moderatorLogin.csrf)
      .send({ name: unique("Moderator category") });
    expect(moderatorCategory.status).toBe(403);

    const missingCsrf = await adminLogin.agent
      .post("/api/admin/categories")
      .send({ name: unique("No CSRF category") });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe("INVALID_CSRF_TOKEN");

    const editorList = await editorLogin.agent.get("/api/admin/articles");
    expect(editorList.status).toBe(200);

    const suffix = randomUUID().slice(0, 8);
    const editorCategory = await editorLogin.agent
      .post("/api/admin/categories")
      .set("X-CSRF-Token", editorLogin.csrf)
      .send({
        name: `Editorial category ${suffix}`,
        slug: `editorial-category-${suffix}`,
      });
    expect(editorCategory.status).toBe(201);
  });

  it("creates, validates, updates, and reorders categories", async () => {
    const suffix = randomUUID().slice(0, 8);
    const name = `Regional News ${suffix}`;
    const slug = `regional-news-${suffix}`;
    const created = await createCategory({ name, slug });

    expect(created).toMatchObject({
      name,
      slug,
      isActive: true,
    });

    const duplicateName = await adminLogin.agent
      .post("/api/admin/categories")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        name: name.toUpperCase(),
        slug: `different-slug-${suffix}`,
      });
    expect(duplicateName.status).toBe(409);
    expect(duplicateName.body.error.code).toBe("CATEGORY_NAME_EXISTS");

    const duplicateSlug = await adminLogin.agent
      .post("/api/admin/categories")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        name: `Another category ${suffix}`,
        slug,
      });
    expect(duplicateSlug.status).toBe(409);
    expect(duplicateSlug.body.error.code).toBe("CATEGORY_SLUG_EXISTS");

    const updated = await adminLogin.agent
      .patch(`/api/admin/categories/${created.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        description: "Reporting from across the Middle Belt.",
        sortOrder: 50,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      description: "Reporting from across the Middle Belt.",
      sortOrder: 50,
    });

    const second = await createCategory({ sortOrder: 100 });
    const reordered = await adminLogin.agent
      .patch("/api/admin/categories/reorder")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        items: [
          { id: created.id, sortOrder: 200 },
          { id: second.id, sortOrder: 10 },
        ],
      });
    expect(reordered.status).toBe(200);

    const list = await adminLogin.agent.get("/api/admin/categories");
    const firstIndex = list.body.data.findIndex(
      (category: { id: string }) => category.id === second.id,
    );
    const secondIndex = list.body.data.findIndex(
      (category: { id: string }) => category.id === created.id,
    );
    expect(firstIndex).toBeLessThan(secondIndex);
    expect(revalidationCalls.some((tags) => tags.includes("categories"))).toBe(
      true,
    );
  });

  it("sanitizes article HTML and keeps editorial notes private", async () => {
    const category = await createCategory();
    const suffix = randomUUID().slice(0, 8);
    const slug = `unsafe-article-${suffix}`;
    const created = await createArticle(category.id, {
      title: `Unsafe article ${suffix}`,
      slug,
      body: [
        "<h2>Heading</h2>",
        "<script>alert(1)</script>",
        '<p onclick="evil()">Safe text <a href="javascript:alert(1)">link</a></p>',
        '<img src="javascript:evil()" onerror="evil()">',
      ].join(""),
      tags: ["Middle Belt", "middle belt", "Economy"],
      editorialNotes: "Internal editorial note.",
      sourceReferences: [
        {
          title: "Public source",
          url: "https://example.com/report",
          publisher: "Example Publisher",
        },
      ],
    });

    expect(created.status).toBe("draft");
    expect(created.body).not.toContain("<script");
    expect(created.body).not.toContain("onclick");
    expect(created.body).not.toContain("javascript:");
    expect(created.body).toContain("<h2>Heading</h2>");
    expect(created.tags.map((tag) => tag.name)).toEqual([
      "Economy",
      "Middle Belt",
    ]);
    expect(
      JSON.stringify(created).includes("Internal editorial note."),
    ).toBe(true);

    const publicDraft = await request(app).get(
      `/api/articles/${slug}`,
    );
    expect(publicDraft.status).toBe(404);

    const duplicate = await adminLogin.agent
      .post("/api/admin/articles")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: `Duplicate slug ${suffix}`,
        slug,
        body: "<p>Duplicate.</p>",
        format: "news",
        categoryId: category.id,
      });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("ARTICLE_SLUG_EXISTS");

    const scriptOnly = await adminLogin.agent
      .post("/api/admin/articles")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: `Script only ${suffix}`,
        slug: `script-only-${suffix}`,
        body: "<script>alert(1)</script>",
        format: "news",
        categoryId: category.id,
      });
    expect(scriptOnly.status).toBe(400);
    expect(scriptOnly.body.error.code).toBe("INVALID_ARTICLE_BODY");
  });

  it("publishes only public-ready articles and audits publication", async () => {
    const category = await createCategory();
    const article = await createArticle(category.id, {
      editorialNotes: "Never expose this note.",
      sourceReferences: [
        {
          title: "Verified source",
          url: "https://example.com/source",
          publisher: null,
        },
      ],
      seoTitle: "A search title",
      seoDescription: "A search description.",
      canonicalUrl: "https://example.com/canonical",
    });

    const published = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe("published");
    expect(published.body.data.publishedAt).toBeTruthy();

    expect(
      revalidationCalls.some(
        (tags) =>
          tags.includes("articles") &&
          tags.includes(`article:${article.id}`) &&
          tags.includes(`category:${category.id}`),
      ),
    ).toBe(true);

    const publicArticle = await request(app).get(
      `/api/articles/${article.slug}`,
    );
    expect(publicArticle.status).toBe(200);
    expect(publicArticle.body.data).toMatchObject({
      id: article.id,
      slug: article.slug,
      seoTitle: "A search title",
      canonicalUrl: "https://example.com/canonical",
    });
    expect(publicArticle.body.data.sourceReferences).toEqual([
      {
        title: "Verified source",
        url: "https://example.com/source",
        publisher: null,
      },
    ]);
    expect(publicArticle.body.data).not.toHaveProperty("editorialNotes");
    expect(publicArticle.body.data).not.toHaveProperty("status");
    expect(publicArticle.body.data).not.toHaveProperty("scheduledFor");
    expect(publicArticle.body.data).not.toHaveProperty("author");
    expect(JSON.stringify(publicArticle.body)).not.toContain(
      "Never expose this note.",
    );

    const publicList = await request(app).get("/api/articles");
    expect(
      publicList.body.data.some(
        (item: { id: string }) => item.id === article.id,
      ),
    ).toBe(true);

    const publicCategories = await request(app).get("/api/categories");
    const publicCategory = publicCategories.body.data.find(
      (item: { id: string }) => item.id === category.id,
    );
    expect(publicCategory.articleCount).toBeGreaterThanOrEqual(1);

    const audit = await AuditLogModel.findOne({
      where: {
        entityId: article.id,
        action: "article.published",
      },
    });
    expect(audit).not.toBeNull();
    expect(audit?.actorId).toBe(administrator.id);

    const unpublished = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/unpublish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(unpublished.status).toBe(200);
    expect(unpublished.body.data.status).toBe("draft");

    await request(app).get(`/api/articles/${article.slug}`).expect(404);
  });

  it("updates published articles and invalidates old slugs", async () => {
    const category = await createCategory();
    const article = await createArticle(category.id);
    await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .expect(200);

    const newSlug = `updated-${randomUUID().slice(0, 8)}`;
    const updated = await adminLogin.agent
      .patch(`/api/admin/articles/${article.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: "Updated title",
        slug: newSlug,
        body: "<p>Updated body.</p><script>alert(1)</script>",
        tags: ["Updated", "Middle Belt"],
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.slug).toBe(newSlug);
    expect(updated.body.data.body).not.toContain("<script");

    await request(app).get(`/api/articles/${article.slug}`).expect(404);

    const publicArticle = await request(app).get(
      `/api/articles/${newSlug}`,
    );
    expect(publicArticle.status).toBe(200);
    expect(publicArticle.body.data.tags.map(
      (tag: { name: string }) => tag.name,
    )).toEqual(["Middle Belt", "Updated"]);
  });

  it("schedules publication and publishes due articles from the scheduler", async () => {
    const category = await createCategory();
    const article = await createArticle(category.id);

    const invalidSchedule = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/schedule`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({ scheduledFor: new Date(Date.now() - 60_000).toISOString() });
    expect(invalidSchedule.status).toBe(400);
    expect(invalidSchedule.body.error.code).toBe("INVALID_SCHEDULE_TIME");

    const scheduledFor = new Date(Date.now() + 1_500);
    const scheduled = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/schedule`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({ scheduledFor: scheduledFor.toISOString() });
    expect(scheduled.status).toBe(200);
    expect(scheduled.body.data.status).toBe("scheduled");

    await request(app).get(`/api/articles/${article.slug}`).expect(404);

    await new Promise((resolve) => setTimeout(resolve, 1_600));

    const scheduledRevalidation: string[][] = [];
    const result = await publishDueScheduledArticles({
      revalidator: async (tags) => {
        scheduledRevalidation.push(tags);
      },
    });

    expect(result.publishedArticleIds).toContain(article.id);
    expect(result.skippedArticleIds).toEqual([]);
    expect(
      scheduledRevalidation.some((tags) =>
        tags.includes(`article:${article.id}`),
      ),
    ).toBe(true);

    const stored = await ArticleModel.findByPk(article.id);
    expect(stored?.status).toBe("published");
    expect(stored?.scheduledFor).toBeNull();
    expect(stored?.publishedAt?.getTime()).toBeGreaterThanOrEqual(
      scheduledFor.getTime(),
    );

    const publicArticle = await request(app).get(
      `/api/articles/${article.slug}`,
    );
    expect(publicArticle.status).toBe(200);

    const audit = await AuditLogModel.findOne({
      where: {
        entityId: article.id,
        action: "article.published",
      },
    });
    expect(audit?.actorId).toBeNull();
    expect(audit?.metadata).toMatchObject({ source: "scheduler" });
  });

  it("blocks category archiving while articles still reference it", async () => {
    const category = await createCategory();
    const article = await createArticle(category.id);

    const blocked = await adminLogin.agent
      .post(`/api/admin/categories/${category.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("CATEGORY_IN_USE");

    const archivedArticle = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(archivedArticle.status).toBe(200);
    expect(archivedArticle.body.data.status).toBe("archived");

    const editArchived = await adminLogin.agent
      .patch(`/api/admin/articles/${article.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({ title: "Cannot edit" });
    expect(editArchived.status).toBe(409);
    expect(editArchived.body.error.code).toBe("ARTICLE_ARCHIVED");

    const archivedCategory = await adminLogin.agent
      .post(`/api/admin/categories/${category.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(archivedCategory.status).toBe(200);
    expect(archivedCategory.body.data.isActive).toBe(false);

    const publicCategories = await request(app).get("/api/categories");
    expect(
      publicCategories.body.data.some(
        (item: { id: string }) => item.id === category.id,
      ),
    ).toBe(false);

    const publicCategory = await request(app).get(
      `/api/categories/${category.slug}`,
    );
    expect(publicCategory.status).toBe(404);

    const restored = await adminLogin.agent
      .post(`/api/admin/categories/${category.id}/restore`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(restored.status).toBe(200);
    expect(restored.body.data.isActive).toBe(true);
  });

  it("requires public image media before a featured article can publish", async () => {
    const category = await createCategory();
    const media = await MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `private/${randomUUID()}.jpg`,
      originalName: "featured.jpg",
      mimeType: "image/jpeg",
      byteSize: "1024",
      kind: "image",
      visibility: "private",
      width: 1200,
      height: 800,
      uploadedById: null,
    });
    const article = await createArticle(category.id, {
      featuredMediaId: media.id,
    });

    const blocked = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("ARTICLE_NOT_READY");

    await media.update({ visibility: "public" });

    const published = await adminLogin.agent
      .post(`/api/admin/articles/${article.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(published.status).toBe(200);
    expect(published.body.data.featuredMedia).toMatchObject({
      id: media.id,
      kind: "image",
    });

    const publicArticle = await request(app).get(
      `/api/articles/${article.slug}`,
    );
    expect(publicArticle.status).toBe(200);
    expect(publicArticle.body.data.featuredMedia).toMatchObject({
      id: media.id,
      mimeType: "image/jpeg",
    });
    expect(JSON.stringify(publicArticle.body)).not.toContain(media.objectKey);
    expect(publicArticle.body.data.featuredMedia).not.toHaveProperty(
      "visibility",
    );
  });

  it("keeps draft, review, scheduled, and archived content out of public APIs", async () => {
    const category = await createCategory();
    const draft = await createArticle(category.id);
    const review = await createArticle(category.id);

    const reviewResponse = await adminLogin.agent
      .post(`/api/admin/articles/${review.id}/submit-review`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(reviewResponse.status).toBe(200);
    expect(reviewResponse.body.data.status).toBe("review");

    const scheduled = await createArticle(category.id);
    const scheduledResponse = await adminLogin.agent
      .post(`/api/admin/articles/${scheduled.id}/schedule`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        scheduledFor: new Date(Date.now() + 3_600_000).toISOString(),
      });
    expect(scheduledResponse.status).toBe(200);

    const archived = await createArticle(category.id);
    const archivedResponse = await adminLogin.agent
      .post(`/api/admin/articles/${archived.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(archivedResponse.status).toBe(200);

    for (const article of [draft, review, scheduled, archived]) {
      await request(app).get(`/api/articles/${article.slug}`).expect(404);
    }

    const publicList = await request(app).get("/api/articles");
    const publicIds = new Set(
      publicList.body.data.map((item: { id: string }) => item.id),
    );
    for (const article of [draft, review, scheduled, archived]) {
      expect(publicIds.has(article.id)).toBe(false);
    }

    const categoryCount = await ArticleModel.count({
      where: { categoryId: category.id, status: "published" },
    });
    expect(categoryCount).toBe(0);
  });

  // ── Magazine tests ──────────────────────────────────────────────────────────

  async function createMagazine(
    overrides: Record<string, unknown> = {},
  ) {
    const suffix = randomUUID().slice(0, 8);
    const response = await adminLogin.agent
      .post("/api/admin/magazines")
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: `Magazine ${suffix}`,
        slug: `magazine-${suffix}`,
        description: "A test edition.",
        ...overrides,
      });

    return response;
  }

  async function createMediaAsset(
    overrides: Record<string, unknown> = {},
  ) {
    return MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `test/${randomUUID()}.pdf`,
      originalName: "edition.pdf",
      mimeType: "application/pdf",
      byteSize: "2048",
      kind: "document",
      visibility: "public",
      uploadedById: administrator.id,
      ...overrides,
    });
  }

  it("searches, filters, sorts, and paginates published articles", async () => {
    const token = `search${randomUUID().replaceAll("-", "").slice(0, 10)}`;
    const draftToken = `draft${randomUUID().replaceAll("-", "").slice(0, 10)}`;
    const categoryA = await createCategory({ name: `Search A ${token}` });
    const categoryB = await createCategory({ name: `Search B ${token}` });
    const topicName = `Topic ${token}`;

    const first = await createArticle(categoryA.id, {
      title: `First ${token} report`,
      body: `<p>The ${token} economy is changing.</p>`,
      format: "news",
      tags: [topicName],
    });
    const second = await createArticle(categoryA.id, {
      title: `Second ${token} analysis`,
      body: `<p>Analysis of the ${token} economy.</p>`,
      format: "analysis",
      tags: ["Middle Belt"],
    });
    const third = await createArticle(categoryB.id, {
      title: `Third ${token} interview`,
      body: `<p>An interview about ${token}.</p>`,
      format: "interview",
      tags: ["Middle Belt"],
    });
    const draft = await createArticle(categoryA.id, {
      title: `Draft ${draftToken} report`,
      body: `<p>Unpublished ${draftToken} notes.</p>`,
      tags: [`Draft topic ${draftToken}`],
    });

    for (const article of [first, second, third]) {
      const published = await adminLogin.agent
        .post(`/api/admin/articles/${article.id}/publish`)
        .set("X-CSRF-Token", adminLogin.csrf);
      expect(published.status).toBe(200);
    }

    await ArticleModel.update(
      { publishedAt: new Date("2024-01-01T00:00:00.000Z") },
      { where: { id: first.id } },
    );
    await ArticleModel.update(
      { publishedAt: new Date("2024-02-01T00:00:00.000Z") },
      { where: { id: second.id } },
    );
    await ArticleModel.update(
      { publishedAt: new Date("2024-03-01T00:00:00.000Z") },
      { where: { id: third.id } },
    );

    const search = await request(app).get("/api/articles").query({ q: token });
    expect(search.status).toBe(200);
    const searchIds = search.body.data.map(
      (article: { id: string }) => article.id,
    );
    expect(searchIds.sort()).toEqual([first.id, second.id, third.id].sort());
    expect(searchIds).not.toContain(draft.id);
    expect(search.body.meta).toMatchObject({
      page: 1,
      pageSize: 20,
      total: 3,
      totalPages: 1,
      sort: "relevance",
      query: token,
    });
    expect(search.body.data[0]).not.toHaveProperty("editorialNotes");
    expect(search.body.data[0]).not.toHaveProperty("status");

    const firstPage = await request(app)
      .get("/api/articles")
      .query({ q: token, limit: 2, page: 1 });
    const secondPage = await request(app)
      .get("/api/articles")
      .query({ q: token, limit: 2, page: 2 });
    expect(firstPage.body.data).toHaveLength(2);
    expect(secondPage.body.data).toHaveLength(1);
    expect(firstPage.body.meta).toMatchObject({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });
    expect(secondPage.body.meta).toMatchObject({
      page: 2,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });

    const categoryFilter = await request(app)
      .get("/api/articles")
      .query({ q: token, category: categoryA.slug });
    expect(categoryFilter.body.meta.total).toBe(2);
    expect(
      categoryFilter.body.data.map((article: { id: string }) => article.id).sort(),
    ).toEqual([first.id, second.id].sort());

    const tagFilter = await request(app)
      .get("/api/articles")
      .query({ q: token, tag: first.tags[0]!.slug });
    expect(tagFilter.body.meta.total).toBe(1);
    expect(tagFilter.body.data[0].id).toBe(first.id);

    const formatFilter = await request(app)
      .get("/api/articles")
      .query({ q: token, format: "analysis" });
    expect(formatFilter.body.meta.total).toBe(1);
    expect(formatFilter.body.data[0].id).toBe(second.id);

    const oldest = await request(app)
      .get("/api/articles")
      .query({ q: token, sort: "oldest" });
    expect(oldest.body.data[0].id).toBe(first.id);
    expect(oldest.body.meta.sort).toBe("oldest");

    const newest = await request(app)
      .get("/api/articles")
      .query({ q: token, sort: "newest" });
    expect(newest.body.data[0].id).toBe(third.id);

    const onlyDraft = await request(app)
      .get("/api/articles")
      .query({ q: draftToken });
    expect(onlyDraft.body.meta.total).toBe(0);
    expect(onlyDraft.body.data).toEqual([]);

    const tags = await request(app).get("/api/tags");
    expect(tags.status).toBe(200);
    const publicTopic = tags.body.data.find(
      (tag: { slug: string }) => tag.slug === first.tags[0]!.slug,
    );
    expect(publicTopic.articleCount).toBeGreaterThanOrEqual(1);
    expect(
      tags.body.data.some(
        (tag: { slug: string }) => tag.slug === draft.tags[0]!.slug,
      ),
    ).toBe(false);

    for (const query of [
      { page: 0 },
      { limit: 51 },
      { sort: "unsupported" },
      { category: "Not_A_Slug" },
    ]) {
      const invalid = await request(app).get("/api/articles").query(query);
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("searches and paginates published magazines without exposing drafts", async () => {
    const token = `edition${randomUUID().replaceAll("-", "").slice(0, 10)}`;
    const draftToken = `draft${randomUUID().replaceAll("-", "").slice(0, 10)}`;
    const media = await createMediaAsset();

    const first = await createMagazine({
      title: `First ${token} edition`,
      description: `The first ${token} edition.`,
      fileMediaId: media.id,
    });
    const second = await createMagazine({
      title: `Second ${token} edition`,
      description: `The second ${token} edition.`,
      fileMediaId: media.id,
    });
    const third = await createMagazine({
      title: `Third ${token} edition`,
      description: `The third ${token} edition.`,
      fileMediaId: media.id,
    });
    const draft = await createMagazine({
      title: `Draft ${draftToken} edition`,
      description: `Unpublished ${draftToken} edition.`,
      fileMediaId: media.id,
    });

    for (const magazine of [first, second, third]) {
      const published = await adminLogin.agent
        .post(`/api/admin/magazines/${magazine.body.data.id}/publish`)
        .set("X-CSRF-Token", adminLogin.csrf);
      expect(published.status).toBe(200);
    }

    await MagazineEditionModel.update(
      { publishedAt: new Date("2024-04-01T00:00:00.000Z") },
      { where: { id: first.body.data.id } },
    );
    await MagazineEditionModel.update(
      { publishedAt: new Date("2024-05-01T00:00:00.000Z") },
      { where: { id: second.body.data.id } },
    );
    await MagazineEditionModel.update(
      { publishedAt: new Date("2024-06-01T00:00:00.000Z") },
      { where: { id: third.body.data.id } },
    );

    const search = await request(app)
      .get("/api/magazines")
      .query({ q: token });
    expect(search.status).toBe(200);
    const searchIds = search.body.data.map(
      (magazine: { id: string }) => magazine.id,
    );
    expect(searchIds.sort()).toEqual(
      [
        first.body.data.id,
        second.body.data.id,
        third.body.data.id,
      ].sort(),
    );
    expect(searchIds).not.toContain(draft.body.data.id);
    expect(search.body.meta).toMatchObject({
      total: 3,
      totalPages: 1,
      sort: "relevance",
      query: token,
    });
    expect(search.body.data[0]).not.toHaveProperty("status");
    expect(search.body.data[0]).not.toHaveProperty("createdBy");

    const paged = await request(app)
      .get("/api/magazines")
      .query({ q: token, page: 2, limit: 2 });
    expect(paged.body.data).toHaveLength(1);
    expect(paged.body.meta).toMatchObject({
      page: 2,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });

    const oldest = await request(app)
      .get("/api/magazines")
      .query({ q: token, sort: "oldest" });
    expect(oldest.body.data[0].id).toBe(first.body.data.id);

    const newest = await request(app)
      .get("/api/magazines")
      .query({ q: token, sort: "newest" });
    expect(newest.body.data[0].id).toBe(third.body.data.id);

    const onlyDraft = await request(app)
      .get("/api/magazines")
      .query({ q: draftToken });
    expect(onlyDraft.body.meta.total).toBe(0);

    for (const query of [
      { page: 0 },
      { limit: 51 },
      { sort: "unsupported" },
    ]) {
      const invalid = await request(app).get("/api/magazines").query(query);
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("protects magazine administration and enforces permissions", async () => {
    await request(app).get("/api/admin/magazines").expect(401);
    const publicMagazines = await request(app)
      .get("/api/magazines")
      .expect(200);
    expect(Array.isArray(publicMagazines.body.data)).toBe(true);

    const moderatorMagazines = await moderatorLogin.agent.get(
      "/api/admin/magazines",
    );
    expect(moderatorMagazines.status).toBe(403);
    expect(moderatorMagazines.body.error.code).toBe("FORBIDDEN");

    const editorMagazines = await editorLogin.agent.get(
      "/api/admin/magazines",
    );
    expect(editorMagazines.status).toBe(200);
  });

  it("creates, updates, publishes, and archives magazines", async () => {
    const created = await createMagazine();
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe("draft");
    expect(created.body.data.title).toBeTruthy();
    expect(created.body.data.slug).toBeTruthy();

    // Duplicate slug
    const duplicate = await createMagazine({
      slug: created.body.data.slug,
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("MAGAZINE_SLUG_EXISTS");

    // Update
    const updated = await adminLogin.agent
      .patch(`/api/admin/magazines/${created.body.data.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({
        title: "Updated Magazine Title",
        editionNumber: "Issue 1",
        downloadEnabled: true,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe("Updated Magazine Title");
    expect(updated.body.data.editionNumber).toBe("Issue 1");
    expect(updated.body.data.downloadEnabled).toBe(true);

    // Cannot publish without a file
    const noFile = await adminLogin.agent
      .post(`/api/admin/magazines/${created.body.data.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(noFile.status).toBe(409);
    expect(noFile.body.error.code).toBe("MAGAZINE_NOT_READY");

    // Create a media asset and attach it
    const media = await createMediaAsset();

    const withFile = await adminLogin.agent
      .patch(`/api/admin/magazines/${created.body.data.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({ fileMediaId: media.id });
    expect(withFile.status).toBe(200);

    // Publish
    revalidationCalls.length = 0;
    const published = await adminLogin.agent
      .post(`/api/admin/magazines/${created.body.data.id}/publish`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(published.status).toBe(200);
    expect(published.body.data.status).toBe("published");
    expect(published.body.data.publishedAt).toBeTruthy();
    expect(
      revalidationCalls.some((tags) => tags.includes("magazines")),
    ).toBe(true);

    // Should appear in public list
    const publicList = await request(app).get("/api/magazines");
    expect(publicList.status).toBe(200);
    expect(
      publicList.body.data.some(
        (item: { id: string }) => item.id === created.body.data.id,
      ),
    ).toBe(true);

    // Should appear at public slug
    const publicMag = await request(app).get(
      `/api/magazines/${created.body.data.slug}`,
    );
    expect(publicMag.status).toBe(200);
    expect(publicMag.body.data.id).toBe(created.body.data.id);
    expect(publicMag.body.data).not.toHaveProperty("status");
    expect(publicMag.body.data).not.toHaveProperty("createdBy");

    // Archive
    const archived = await adminLogin.agent
      .post(`/api/admin/magazines/${created.body.data.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(archived.status).toBe(200);
    expect(archived.body.data.status).toBe("archived");

    // Should no longer appear in public list
    const publicListAfter = await request(app).get("/api/magazines");
    expect(
      publicListAfter.body.data.some(
        (item: { id: string }) => item.id === created.body.data.id,
      ),
    ).toBe(false);

    // Should 404 at public slug
    await request(app)
      .get(`/api/magazines/${created.body.data.slug}`)
      .expect(404);

    // Cannot edit archived magazine
    const editArchived = await adminLogin.agent
      .patch(`/api/admin/magazines/${created.body.data.id}`)
      .set("X-CSRF-Token", adminLogin.csrf)
      .send({ title: "Cannot edit" });
    expect(editArchived.status).toBe(409);
    expect(editArchived.body.error.code).toBe("MAGAZINE_ARCHIVED");

    // Restore
    const restored = await adminLogin.agent
      .post(`/api/admin/magazines/${created.body.data.id}/restore`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(restored.status).toBe(200);
    expect(restored.body.data.status).toBe("draft");
  });

  it("keeps draft and archived magazines out of public APIs", async () => {
    const draft = await createMagazine();
    expect(draft.body.data.status).toBe("draft");

    const archived = await createMagazine();
    const archiveResponse = await adminLogin.agent
      .post(`/api/admin/magazines/${archived.body.data.id}/archive`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(archiveResponse.status).toBe(200);

    for (const magazine of [draft.body.data, archived.body.data]) {
      await request(app).get(`/api/magazines/${magazine.slug}`).expect(404);
    }

    const publicList = await request(app).get("/api/magazines");
    const publicIds = new Set(
      publicList.body.data.map((item: { id: string }) => item.id),
    );
    expect(publicIds.has(draft.body.data.id)).toBe(false);
    expect(publicIds.has(archived.body.data.id)).toBe(false);
  });

  it("deletes an article permanently and removes its attached files", async () => {
    const category = await createCategory();
    const media = await createMediaAsset({
      objectKey: `test/${randomUUID()}.jpg`,
      originalName: "cover.jpg",
      mimeType: "image/jpeg",
      kind: "image",
      byteSize: "4096",
    });

    const article = await createArticle(category.id, {
      featuredMediaId: media.id,
    });

    // Unauthenticated requests are rejected.
    await request(app).delete(`/api/admin/articles/${article.id}`).expect(401);

    // A role without content:manage is rejected.
    const forbidden = await moderatorLogin.agent
      .delete(`/api/admin/articles/${article.id}`)
      .set("X-CSRF-Token", moderatorLogin.csrf);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe("FORBIDDEN");

    // A missing CSRF token is rejected.
    const missingCsrf = await adminLogin.agent.delete(
      `/api/admin/articles/${article.id}`,
    );
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe("INVALID_CSRF_TOKEN");

    // An unknown article returns 404.
    const unknown = await adminLogin.agent
      .delete(`/api/admin/articles/${randomUUID()}`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("ARTICLE_NOT_FOUND");

    // The article is still present before the delete runs.
    await expect(ArticleModel.findByPk(article.id)).resolves.not.toBeNull();

    const deleted = await adminLogin.agent
      .delete(`/api/admin/articles/${article.id}`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data).toMatchObject({ id: article.id });

    // The row is removed entirely — not soft deleted.
    await expect(
      ArticleModel.unscoped().findByPk(article.id),
    ).resolves.toBeNull();

    // The attached file is removed from storage and from the media library.
    await expect(MediaAssetModel.findByPk(media.id)).resolves.toBeNull();

    // The article disappears from the admin list and the public API.
    const adminList = await adminLogin.agent.get("/api/admin/articles");
    expect(
      adminList.body.data.some(
        (item: { id: string }) => item.id === article.id,
      ),
    ).toBe(false);

    await request(app).get(`/api/articles/${article.slug}`).expect(404);

    const audit = await AuditLogModel.findOne({
      where: { action: "article.deleted", entityId: article.id },
    });
    expect(audit).not.toBeNull();
  });

  it("keeps a media file that is still referenced by other content", async () => {
    const category = await createCategory();
    const shared = await createMediaAsset({
      objectKey: `test/${randomUUID()}.jpg`,
      originalName: "shared.jpg",
      mimeType: "image/jpeg",
      kind: "image",
      byteSize: "4096",
    });

    const first = await createArticle(category.id, { featuredMediaId: shared.id });
    const second = await createArticle(category.id, {
      featuredMediaId: shared.id,
    });

    const deleted = await adminLogin.agent
      .delete(`/api/admin/articles/${first.id}`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(deleted.status).toBe(200);

    // The shared file must survive because the second article still uses it.
    await expect(MediaAssetModel.findByPk(shared.id)).resolves.not.toBeNull();
    await expect(ArticleModel.findByPk(second.id)).resolves.not.toBeNull();
  });

  it("deletes a magazine edition and its attached cover and PDF", async () => {
    const cover = await createMediaAsset({
      objectKey: `test/${randomUUID()}.png`,
      originalName: "cover.png",
      mimeType: "image/png",
      kind: "image",
      byteSize: "8192",
    });
    const file = await createMediaAsset();

    const created = await createMagazine({
      coverMediaId: cover.id,
      fileMediaId: file.id,
    });
    expect(created.status).toBe(201);

    const magazineId = created.body.data.id as string;
    const slug = created.body.data.slug as string;

    await request(app).delete(`/api/admin/magazines/${magazineId}`).expect(401);

    const forbidden = await moderatorLogin.agent
      .delete(`/api/admin/magazines/${magazineId}`)
      .set("X-CSRF-Token", moderatorLogin.csrf);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe("FORBIDDEN");

    const missingCsrf = await adminLogin.agent.delete(
      `/api/admin/magazines/${magazineId}`,
    );
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe("INVALID_CSRF_TOKEN");

    const unknown = await adminLogin.agent
      .delete(`/api/admin/magazines/${randomUUID()}`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("MAGAZINE_NOT_FOUND");

    const deleted = await adminLogin.agent
      .delete(`/api/admin/magazines/${magazineId}`)
      .set("X-CSRF-Token", adminLogin.csrf);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data).toMatchObject({ id: magazineId });

    await expect(
      MagazineEditionModel.unscoped().findByPk(magazineId),
    ).resolves.toBeNull();

    await expect(MediaAssetModel.findByPk(cover.id)).resolves.toBeNull();
    await expect(MediaAssetModel.findByPk(file.id)).resolves.toBeNull();

    await request(app).get(`/api/magazines/${slug}`).expect(404);

    const adminList = await adminLogin.agent.get("/api/admin/magazines");
    expect(
      adminList.body.data.some(
        (item: { id: string }) => item.id === magazineId,
      ),
    ).toBe(false);
  });

  it("requires an image for a magazine cover and a document for the edition file", async () => {
    const cover = await createMediaAsset({
      objectKey: `test/${randomUUID()}.png`,
      originalName: "cover.png",
      mimeType: "image/png",
      kind: "image",
      byteSize: "8192",
    });
    const file = await createMediaAsset();

    const coverAsFile = await createMagazine({ coverMediaId: file.id });
    expect(coverAsFile.status).toBe(400);
    expect(coverAsFile.body.error.code).toBe("INVALID_MEDIA");

    const fileAsCover = await createMagazine({ fileMediaId: cover.id });
    expect(fileAsCover.status).toBe(400);
    expect(fileAsCover.body.error.code).toBe("INVALID_MEDIA");

    const valid = await createMagazine({
      coverMediaId: cover.id,
      fileMediaId: file.id,
    });
    expect(valid.status).toBe(201);
    expect(valid.body.data.coverMedia).toMatchObject({ id: cover.id });
    expect(valid.body.data.fileMedia).toMatchObject({ id: file.id });
  });

  it("streams the readable file of a published magazine edition", async () => {
    const storageModule = await import("../src/media/storage.js");
    const original = storageModule.getStorageAdapter();
    const payload = Buffer.from("%PDF-1.7 magazine edition");

    storageModule.setStorageAdapter({
      providerName: original.providerName,
      bucketName: original.bucketName,
      put: (key, options) => original.put(key, options),
      delete: (key) => original.delete(key),
      getSignedUrl: (key, seconds) => original.getSignedUrl(key, seconds),
      getPublicUrl: (key) => original.getPublicUrl(key),
      read: async () => ({
        stream: Readable.from([payload]),
        contentLength: payload.byteLength,
        contentType: "application/pdf",
      }),
    });

    try {
      const file = await createMediaAsset();
      const created = await createMagazine({ fileMediaId: file.id });
      const slug = created.body.data.slug as string;

      // An unpublished edition is not readable.
      await request(app).get(`/api/magazines/${slug}/file`).expect(404);

      const published = await adminLogin.agent
        .post(`/api/admin/magazines/${created.body.data.id}/publish`)
        .set("X-CSRF-Token", adminLogin.csrf);
      expect(published.status).toBe(200);

      const streamed = await request(app).get(`/api/magazines/${slug}/file`);
      expect(streamed.status).toBe(200);
      expect(streamed.headers["content-type"]).toContain("application/pdf");
      expect(streamed.headers["content-disposition"]).toContain("inline");
      expect(Buffer.from(streamed.body).toString()).toBe(payload.toString());

      const download = await request(app).get(
        `/api/magazines/${slug}/file?download=1`,
      );
      expect(download.status).toBe(200);
      expect(download.headers["content-disposition"]).toContain("attachment");

      await request(app)
        .get(`/api/magazines/${slug}/file`)
        .expect(200);
    } finally {
      storageModule.setStorageAdapter(original);
    }
  });
});
