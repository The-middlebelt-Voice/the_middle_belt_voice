import { createHash, randomUUID } from "node:crypto";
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

const describeAnalytics = testDatabaseUrl ? describe : describe.skip;

describeAnalytics("website analytics", () => {
  let app: Express;
  let sequelize: Sequelize;
  let closeDatabase: () => Promise<void>;
  let ArticleModel: typeof import("../src/models/article.js").Article;
  let MagazineModel: typeof import("../src/models/magazine-edition.js").MagazineEdition;
  let MediaAssetModel: typeof import("../src/models/media-asset.js").MediaAsset;
  let CategoryModel: typeof import("../src/models/category.js").Category;
  let ContentViewModel: typeof import("../src/models/content-view.js").ContentView;
  let ContentShareModel: typeof import("../src/models/content-share.js").ContentShare;
  let AdminUserModel: typeof import("../src/models/admin-user.js").AdminUser;
  let RoleModel: typeof import("../src/models/role.js").Role;
  let GuestModel: typeof import("../src/models/guest.js").Guest;
  let GuestLikeModel: typeof import("../src/models/guest-like.js").GuestLike;
  let CommentModel: typeof import("../src/models/comment.js").Comment;
  let EmailSubscriptionModel: typeof import("../src/models/email-subscription.js").EmailSubscription;
  let hashPassword: (password: string) => Promise<string>;
  let categoryId: string;
  let adminAgent: ReturnType<typeof request.agent>;

  async function createArticle(
    overrides: {
      status?: "draft" | "review" | "scheduled" | "published";
      publishedAt?: Date | null;
      scheduledFor?: Date | null;
      archivedAt?: Date | null;
      categoryId?: string;
    } = {},
  ) {
    const suffix = randomUUID().slice(0, 8);
    const status = overrides.status ?? "published";

    return ArticleModel.create({
      title: `Analytics article ${suffix}`,
      slug: `analytics-article-${suffix}`,
      excerpt: "Analytics test article.",
      body: "<p>Analytics test body.</p>",
      format: "news",
      status,
      categoryId: overrides.categoryId ?? categoryId,
      publishedAt:
        overrides.publishedAt !== undefined
          ? overrides.publishedAt
          : status === "published"
            ? new Date()
            : null,
      scheduledFor: overrides.scheduledFor ?? null,
      archivedAt: overrides.archivedAt ?? null,
    });
  }

  async function createGuest() {
    return GuestModel.create({
      tokenHash: createHash("sha256")
        .update(`${randomUUID()}-${Date.now()}`)
        .digest("hex"),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
  }

  function track(payload: Record<string, unknown>) {
    return request(app)
      .post("/api/analytics/track")
      .set("User-Agent", "Analytics Test Reader/1.0")
      .send(payload);
  }

  function share(payload: Record<string, unknown>) {
    return request(app)
      .post("/api/analytics/share")
      .set("User-Agent", "Analytics Test Reader/1.0")
      .send(payload);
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
    ContentViewModel = modelsModule.ContentView;
    ContentShareModel = modelsModule.ContentShare;
    AdminUserModel = modelsModule.AdminUser;
    RoleModel = modelsModule.Role;
    GuestModel = modelsModule.Guest;
    GuestLikeModel = modelsModule.GuestLike;
    CommentModel = modelsModule.Comment;
    EmailSubscriptionModel = modelsModule.EmailSubscription;
    hashPassword = passwordModule.hashPassword;

    await sequelize.authenticate();

    const migrator = migratorModule.createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();

    const role = await RoleModel.findOne({ where: { name: "editor" } });

    if (!role) {
      throw new Error("Editor role was not seeded");
    }

    const editor = await AdminUserModel.create({
      email: `analytics-${randomUUID()}@example.test`,
      passwordHash: await hashPassword(testPassword),
      displayName: "Analytics Editor",
      roleId: role.id,
      isActive: true,
      lastLoginAt: null,
    });

    const category = await CategoryModel.create({
      name: `Analytics ${randomUUID().slice(0, 8)}`,
      slug: `analytics-${randomUUID().slice(0, 8)}`,
      isActive: true,
    });
    categoryId = category.id;

    app = appModule.createApp({ contentRevalidator: async () => {} });

    adminAgent = request.agent(app);
    const login = await adminAgent
      .post("/api/admin/auth/login")
      .send({ email: editor.email, password: testPassword });
    expect(login.status).toBe(200);
  }, 60_000);

  beforeEach(async () => {
    if (!sequelize) return;
    await ContentViewModel.destroy({ where: {} });
    await ContentShareModel.destroy({ where: {} });
  });

  afterAll(async () => {
    if (!sequelize) return;
    const { createMigrator } = await import("../src/database/migrator.js");
    await createMigrator(sequelize).down({ to: 0 });
    await closeDatabase();
  }, 60_000);

  it("records one view per visitor window even under concurrent requests", async () => {
    const article = await createArticle();

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        track({ contentType: "article", articleId: article.id }),
      ),
    );

    expect(results.some((result) => result.status === 201)).toBe(true);
    expect(
      results.every((result) => result.status === 201 || result.status === 200),
    ).toBe(true);
    expect(await ContentViewModel.count()).toBe(1);

    const later = await track({
      contentType: "article",
      articleId: article.id,
    });
    expect(later.status).toBe(200);
    expect(later.body.tracked).toBe(false);
    expect(await ContentViewModel.count()).toBe(1);
  });

  it("does not track content that is not publicly available", async () => {
    const draft = await createArticle({ status: "draft" });
    const scheduled = await createArticle({
      status: "scheduled",
      scheduledFor: new Date(Date.now() + 60_000),
    });
    const archived = await createArticle({
      status: "published",
      archivedAt: new Date(),
    });

    for (const article of [draft, scheduled, archived]) {
      const result = await track({
        contentType: "article",
        articleId: article.id,
      });
      expect(result.status).toBe(202);
      expect(result.body.tracked).toBe(false);
    }

    expect(await ContentViewModel.count()).toBe(0);
  });

  it("deduplicates repeated shares and normalizes the platform", async () => {
    const file = await MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `analytics/${randomUUID()}.pdf`,
      originalName: "analytics.pdf",
      mimeType: "application/pdf",
      byteSize: "1024",
      kind: "document",
      visibility: "private",
    });
    const magazine = await MagazineModel.create({
      title: "Analytics Magazine",
      slug: `analytics-magazine-${randomUUID().slice(0, 8)}`,
      status: "published",
      publishedAt: new Date(),
      fileMediaId: file.id,
    });

    const first = await share({
      contentType: "magazine",
      magazineId: magazine.id,
      platform: "Facebook",
    });
    expect(first.status).toBe(201);

    const duplicate = await share({
      contentType: "magazine",
      magazineId: magazine.id,
      platform: "facebook",
    });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.tracked).toBe(false);

    const stored = await ContentShareModel.findOne();
    expect(stored?.platform).toBe("facebook");
    expect(await ContentShareModel.count()).toBe(1);

    const unknownPlatform = await share({
      contentType: "magazine",
      magazineId: magazine.id,
      platform: "not-a-real-platform",
    });
    expect(unknownPlatform.status).toBe(201);
    expect(
      await ContentShareModel.count({ where: { platform: "other" } }),
    ).toBe(1);
  });

  it("protects admin analytics and excludes unpublished top content", async () => {
    const published = await createArticle();
    const draft = await createArticle({ status: "draft" });

    await ContentViewModel.bulkCreate([
      {
        contentType: "article",
        articleId: published.id,
        visitorKey: "visitor-published",
        viewedAt: new Date(),
      },
      {
        contentType: "article",
        articleId: published.id,
        visitorKey: "visitor-published-two",
        viewedAt: new Date(),
      },
      {
        contentType: "article",
        articleId: draft.id,
        visitorKey: "visitor-draft",
        viewedAt: new Date(),
      },
    ]);

    await request(app).get("/api/admin/analytics/overview").expect(401);

    const overview = await adminAgent.get(
      "/api/admin/analytics/overview?days=30",
    );
    expect(overview.status).toBe(200);
    expect(overview.body.totalViews).toBe(3);
    expect(overview.body.approximateUniqueVisitors).toBe(3);

    const top = await adminAgent.get(
      "/api/admin/analytics/top-content?days=30&limit=10",
    );
    expect(top.status).toBe(200);
    expect(top.body.topArticles).toHaveLength(1);
    expect(top.body.topArticles[0].id).toBe(published.id);
    expect(
      top.body.topArticles.some(
        (item: { id: string }) => item.id === draft.id,
      ),
    ).toBe(false);
  });

  it("returns validated per-content analytics", async () => {
    const article = await createArticle();

    const malformed = await adminAgent.get(
      "/api/admin/analytics/content/article/not-a-uuid",
    );
    expect(malformed.status).toBe(400);

    const missing = await adminAgent.get(
      `/api/admin/analytics/content/article/${randomUUID()}`,
    );
    expect(missing.status).toBe(404);

    const guest = await createGuest();

    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "detail-visitor",
      viewedAt: new Date(),
    });
    await ContentShareModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "detail-visitor",
      platform: "copy-link",
      sharedAt: new Date(),
    });
    await GuestLikeModel.create({
      articleId: article.id,
      guestId: guest.id,
    });
    await CommentModel.create({
      articleId: article.id,
      guestId: guest.id,
      authorName: "Phase Nine Reader",
      body: "An approved individual analytics comment.",
      status: "approved",
    });

    const detail = await adminAgent.get(
      `/api/admin/analytics/content/article/${article.id}?days=30`,
    );
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe(article.title);
    expect(detail.body.totalViews).toBe(1);
    expect(detail.body.totalLikes).toBe(1);
    expect(detail.body.totalComments).toBe(1);
    expect(detail.body.totalShares).toBe(1);
    expect(detail.body.engagementActions).toBe(3);
    expect(detail.body.engagementRate).toBe(300);
    expect(detail.body.category).toMatchObject({ id: categoryId });
    expect(detail.body.categoryPerformance).toMatchObject({
      id: categoryId,
      views: 1,
      likes: 1,
      comments: 1,
      shares: 1,
      engagementActions: 3,
      engagementRate: 300,
    });
    expect(detail.body.period.granularity).toBe("day");
    expect(
      detail.body.viewsByDay.find(
        (point: { date: string }) =>
          point.date === new Date().toISOString().slice(0, 10),
      ),
    ).toMatchObject({ views: 1, likes: 1, comments: 1, shares: 1 });
    expect(detail.body.sharesByPlatform).toEqual([
      { platform: "copy-link", count: 1 },
    ]);
  });

  it("extends the overview summary without breaking existing fields", async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 5 * 60 * 1000);
    const end = new Date(now.getTime() + 5 * 60 * 1000);
    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const before = await adminAgent.get(
      `/api/admin/analytics/overview?${query}`,
    );
    expect(before.status).toBe(200);

    const article = await createArticle({ publishedAt: now });
    const guest = await createGuest();

    await GuestLikeModel.create({
      articleId: article.id,
      guestId: guest.id,
      createdAt: now,
    });
    await CommentModel.create({
      articleId: article.id,
      guestId: guest.id,
      authorName: "Phase Three Reader",
      body: "An approved analytics comment.",
      status: "approved",
    });
    await CommentModel.create({
      articleId: article.id,
      guestId: guest.id,
      authorName: "Phase Three Reader",
      body: "A pending analytics comment.",
      status: "pending",
    });
    const activeEmail = `phase3-active-${randomUUID()}@example.test`;
    const pendingEmail = `phase3-pending-${randomUUID()}@example.test`;
    await EmailSubscriptionModel.create({
      email: activeEmail,
      status: "active",
      consentAt: now,
      verifiedAt: now,
    });
    await EmailSubscriptionModel.create({
      email: pendingEmail,
      status: "pending",
      consentAt: now,
    });

    const after = await adminAgent.get(
      `/api/admin/analytics/overview?${query}`,
    );
    expect(after.status).toBe(200);
    expect(after.body.periodDays).toBe(1);
    expect(after.body.content.publishedArticles).toBe(
      before.body.content.publishedArticles + 1,
    );
    expect(after.body.engagement.likes).toBe(before.body.engagement.likes + 1);
    expect(after.body.comments.approvedInPeriod).toBe(
      before.body.comments.approvedInPeriod + 1,
    );
    expect(after.body.comments.submittedInPeriod).toBe(
      before.body.comments.submittedInPeriod + 2,
    );
    expect(after.body.comments.pending).toBeGreaterThanOrEqual(1);
    expect(after.body.subscriptions.active).toBe(
      before.body.subscriptions.active + 1,
    );
    expect(after.body.subscriptions.pending).toBe(
      before.body.subscriptions.pending + 1,
    );
    expect(after.body.subscriptions.total).toBe(
      before.body.subscriptions.total + 2,
    );
    expect(after.body.allTimeViews).toBe(before.body.allTimeViews);
    expect(after.body.allTimeShares).toBe(before.body.allTimeShares);
  });

  it("calculates active subscriber baselines and growth over time", async () => {
    await EmailSubscriptionModel.destroy({ where: {} });

    const start = new Date("2026-01-10T12:00:00.000Z");
    const end = new Date("2026-01-13T12:00:00.000Z");

    await EmailSubscriptionModel.bulkCreate([
      {
        email: `phase7-baseline-active-${randomUUID()}@example.test`,
        status: "active",
        consentAt: new Date("2026-01-01T09:00:00.000Z"),
        verifiedAt: new Date("2026-01-05T09:00:00.000Z"),
        createdAt: new Date("2026-01-01T09:00:00.000Z"),
      },
      {
        email: `phase7-baseline-unsubscribed-${randomUUID()}@example.test`,
        status: "unsubscribed",
        consentAt: new Date("2026-01-01T10:00:00.000Z"),
        verifiedAt: new Date("2026-01-05T10:00:00.000Z"),
        unsubscribedAt: new Date("2026-01-11T01:00:00.000Z"),
        createdAt: new Date("2026-01-01T10:00:00.000Z"),
      },
      {
        email: `phase7-new-active-one-${randomUUID()}@example.test`,
        status: "active",
        consentAt: new Date("2026-01-10T13:00:00.000Z"),
        verifiedAt: new Date("2026-01-10T14:00:00.000Z"),
        createdAt: new Date("2026-01-10T13:00:00.000Z"),
      },
      {
        email: `phase7-new-active-two-${randomUUID()}@example.test`,
        status: "active",
        consentAt: new Date("2026-01-11T10:00:00.000Z"),
        verifiedAt: new Date("2026-01-11T11:00:00.000Z"),
        createdAt: new Date("2026-01-11T10:00:00.000Z"),
      },
      {
        email: `phase7-new-pending-${randomUUID()}@example.test`,
        status: "pending",
        consentAt: new Date("2026-01-12T10:00:00.000Z"),
        verifiedAt: null,
        unsubscribedAt: null,
        createdAt: new Date("2026-01-12T10:00:00.000Z"),
      },
    ]);

    const periodQuery = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const overview = await adminAgent.get(
      `/api/admin/analytics/overview?${periodQuery}`,
    );
    expect(overview.status).toBe(200);
    expect(overview.body.subscriptions).toMatchObject({
      total: 5,
      active: 3,
      pending: 1,
      unsubscribed: 1,
      newInPeriod: 3,
      unsubscribedInPeriod: 1,
      netInPeriod: 2,
      activeAtStart: 2,
      activeChange: 1,
      activeGrowthRate: 50,
    });

    const series = await adminAgent.get(
      `/api/admin/analytics/timeseries?${periodQuery}&granularity=day`,
    );
    expect(series.status).toBe(200);

    const byDate = new Map(
      (
        series.body.subscriptions as Array<{
          date: string;
          newSubscriptions: number;
          verifiedSubscriptions: number;
          unsubscribed: number;
          net: number;
          active: number;
        }>
      ).map((point) => [point.date, point]),
    );

    expect(byDate.get("2026-01-10")).toMatchObject({
      newSubscriptions: 1,
      verifiedSubscriptions: 1,
      unsubscribed: 0,
      net: 1,
      active: 3,
    });
    expect(byDate.get("2026-01-11")).toMatchObject({
      newSubscriptions: 1,
      verifiedSubscriptions: 1,
      unsubscribed: 1,
      net: 0,
      active: 3,
    });
    expect(byDate.get("2026-01-12")).toMatchObject({
      newSubscriptions: 1,
      verifiedSubscriptions: 0,
      unsubscribed: 0,
      net: 1,
      active: 3,
    });
    expect(byDate.get("2026-01-13")).toMatchObject({
      newSubscriptions: 0,
      verifiedSubscriptions: 0,
      unsubscribed: 0,
      net: 0,
      active: 3,
    });
  });

  it("returns UTC-bucketed time series and validates period filters", async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    const article = await createArticle();

    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "phase3-timeseries-visitor",
      viewedAt: now,
    });

    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const response = await adminAgent.get(
      `/api/admin/analytics/timeseries?${query}&granularity=day`,
    );
    expect(response.status).toBe(200);
    expect(response.body.period.granularity).toBe("day");

    const today = now.toISOString().slice(0, 10);
    expect(response.body.views).toContainEqual({ date: today, count: 1 });
    expect(response.body.engagement.length).toBe(response.body.views.length);
    expect(response.body.publications.length).toBe(response.body.views.length);
    expect(response.body.subscriptions.length).toBe(
      response.body.views.length,
    );

    await adminAgent
      .get("/api/admin/analytics/timeseries?days=366")
      .expect(400);
    await adminAgent
      .get(
        `/api/admin/analytics/timeseries?start=${encodeURIComponent(start.toISOString())}`,
      )
      .expect(400);
    await adminAgent
      .get(
        `/api/admin/analytics/timeseries?days=7&${query}`,
      )
      .expect(400);
  });

  it("ranks eligible content by engagement and excludes unpublished content", async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    const published = await createArticle({ publishedAt: now });
    const draft = await createArticle({ status: "draft" });
    const guest = await createGuest();

    await ContentViewModel.bulkCreate([
      {
        contentType: "article",
        articleId: published.id,
        visitorKey: "phase3-rank-one",
        viewedAt: now,
      },
      {
        contentType: "article",
        articleId: published.id,
        visitorKey: "phase3-rank-two",
        viewedAt: now,
      },
      {
        contentType: "article",
        articleId: draft.id,
        visitorKey: "phase3-rank-draft",
        viewedAt: now,
      },
    ]);
    await GuestLikeModel.create({
      articleId: published.id,
      guestId: guest.id,
      createdAt: now,
    });
    await CommentModel.create({
      articleId: published.id,
      guestId: guest.id,
      authorName: "Ranking Reader",
      body: "Approved ranking comment.",
      status: "approved",
    });
    await ContentShareModel.create({
      contentType: "article",
      articleId: published.id,
      visitorKey: "phase3-rank-share",
      platform: "copy-link",
      sharedAt: now,
    });

    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const response = await adminAgent.get(
      `/api/admin/analytics/top-content?${query}&metric=engagement&contentType=article&limit=5`,
    );
    expect(response.status).toBe(200);
    expect(response.body.meta.metric).toBe("engagement");

    const entry = response.body.topArticles.find(
      (item: { id: string }) => item.id === published.id,
    );
    expect(entry).toMatchObject({
      publishedAt: published.publishedAt?.toISOString(),
      category: {
        id: categoryId,
      },
      views: 2,
      likes: 1,
      comments: 1,
      shares: 1,
      engagementActions: 3,
      engagementRate: 150,
      score: 3,
    });
    expect(
      response.body.topArticles.some(
        (item: { id: string }) => item.id === draft.id,
      ),
    ).toBe(false);

    const magazineRanking = await adminAgent.get(
      `/api/admin/analytics/top-content?${query}&metric=likes&contentType=magazine`,
    );
    expect(magazineRanking.status).toBe(200);
    expect(magazineRanking.body.topMagazines).toEqual([]);
  });

  it("returns category-level content and engagement metrics", async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    const suffix = randomUUID().slice(0, 8);
    const category = await CategoryModel.create({
      name: `Phase Three ${suffix}`,
      slug: `phase-three-${suffix}`,
      isActive: true,
      sortOrder: 999,
    });
    const article = await createArticle({
      categoryId: category.id,
      publishedAt: now,
    });
    const guest = await createGuest();

    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "phase3-category-view",
      viewedAt: now,
    });
    await GuestLikeModel.create({
      articleId: article.id,
      guestId: guest.id,
      createdAt: now,
    });
    await ContentShareModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "phase3-category-share",
      platform: "copy-link",
      sharedAt: now,
    });

    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const response = await adminAgent.get(
      `/api/admin/analytics/categories?${query}&sort=views&limit=50`,
    );
    expect(response.status).toBe(200);
    expect(response.body.meta.sort).toBe("views");

    const entry = response.body.categories.find(
      (item: { id: string }) => item.id === category.id,
    );
    expect(entry).toMatchObject({
      publishedArticles: 1,
      newArticles: 1,
      views: 1,
      likes: 1,
      comments: 0,
      shares: 1,
      engagementActions: 2,
      engagementRate: 200,
    });

    const commentSort = await adminAgent.get(
      `/api/admin/analytics/categories?${query}&sort=comments&limit=50`,
    );
    expect(commentSort.status).toBe(200);
    expect(commentSort.body.meta.sort).toBe("comments");
  });

  it("returns recently published content with period metrics", async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    const suffix = randomUUID().slice(0, 8);
    const category = await CategoryModel.create({
      name: `Recent ${suffix}`,
      slug: `recent-${suffix}`,
      isActive: true,
      sortOrder: 999,
    });
    const article = await createArticle({
      categoryId: category.id,
      publishedAt: new Date(now.getTime() - 10 * 60 * 1000),
    });
    const olderArticle = await createArticle({
      categoryId: category.id,
      publishedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
    });
    const magazineFile = await MediaAssetModel.create({
      storageProvider: "test",
      objectKey: `analytics/recent-${suffix}.pdf`,
      originalName: "recent.pdf",
      mimeType: "application/pdf",
      byteSize: "1024",
      kind: "document",
      visibility: "private",
    });
    const magazine = await MagazineModel.create({
      title: `Recent magazine ${suffix}`,
      slug: `recent-magazine-${suffix}`,
      editionNumber: "12",
      status: "published",
      publishedAt: new Date(now.getTime() - 5 * 60 * 1000),
      fileMediaId: magazineFile.id,
    });

    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: `recent-article-${suffix}`,
      viewedAt: now,
    });
    await ContentViewModel.create({
      contentType: "article",
      articleId: olderArticle.id,
      visitorKey: `recent-older-${suffix}`,
      viewedAt: now,
    });
    await ContentShareModel.create({
      contentType: "magazine",
      magazineId: magazine.id,
      visitorKey: `recent-magazine-${suffix}`,
      platform: "copy-link",
      sharedAt: now,
    });

    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const response = await adminAgent.get(
      `/api/admin/analytics/recent-content?${query}&limit=20`,
    );

    expect(response.status).toBe(200);
    const articleItem = response.body.items.find(
      (item: { id: string; contentType: string }) =>
        item.id === article.id && item.contentType === "article",
    );
    expect(articleItem).toMatchObject({
      title: article.title,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
      },
      views: 1,
      shares: 0,
      engagementActions: 0,
      engagementRate: 0,
    });

    const magazineItem = response.body.items.find(
      (item: { id: string; contentType: string }) =>
        item.id === magazine.id && item.contentType === "magazine",
    );
    expect(magazineItem).toMatchObject({
      issueNumber: "12",
      category: null,
      views: 0,
      shares: 1,
      engagementActions: 1,
      engagementRate: null,
    });
    expect(
      response.body.items.some(
        (item: { id: string }) => item.id === olderArticle.id,
      ),
    ).toBe(false);
  });

  it("returns valid empty time series and protects all analytics endpoints", async () => {
    const empty = await adminAgent.get(
      "/api/admin/analytics/timeseries?start=2000-01-01T00:00:00.000Z&end=2000-01-03T00:00:00.000Z",
    );
    expect(empty.status).toBe(200);
    expect(empty.body.views).toEqual([
      { date: "2000-01-01", count: 0 },
      { date: "2000-01-02", count: 0 },
    ]);
    expect(empty.body.engagement.every((item: { total: number }) => item.total === 0)).toBe(true);

    for (const path of [
      "/api/admin/analytics/timeseries?days=30",
      "/api/admin/analytics/categories?days=30",
      "/api/admin/analytics/recent-content?days=30",
      "/api/admin/analytics/top-content?days=30&metric=engagement",
    ]) {
      await request(app).get(path).expect(401);
    }
  });

  it("returns null trackingStartDate when no view records exist", async () => {
    // No ContentViews — table was created but no views have been recorded yet.
    const overview = await adminAgent.get(
      "/api/admin/analytics/overview?days=30",
    );
    expect(overview.status).toBe(200);
    expect(overview.body.trackingStartDate).toBeNull();

    const series = await adminAgent.get(
      "/api/admin/analytics/timeseries?days=30",
    );
    expect(series.status).toBe(200);
    expect(series.body.trackingStartDate).toBeNull();
  });

  it("returns a non-null trackingStartDate once any view is recorded", async () => {
    const article = await createArticle();
    const viewedAt = new Date();
    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "tracking-start-visitor",
      viewedAt,
    });

    const overview = await adminAgent.get(
      "/api/admin/analytics/overview?days=30",
    );
    expect(overview.status).toBe(200);
    expect(overview.body.trackingStartDate).not.toBeNull();
    expect(typeof overview.body.trackingStartDate).toBe("string");

    const series = await adminAgent.get(
      "/api/admin/analytics/timeseries?days=30",
    );
    expect(series.status).toBe(200);
    expect(series.body.trackingStartDate).not.toBeNull();
  });

  it("returns null trackingStartDate in per-content analytics when no views exist", async () => {
    const article = await createArticle();

    const detail = await adminAgent.get(
      `/api/admin/analytics/content/article/${article.id}?days=30`,
    );
    expect(detail.status).toBe(200);
    expect(detail.body.trackingStartDate).toBeNull();
    // Total views is 0 but tracking hasn't started — these are distinct states.
    expect(detail.body.totalViews).toBe(0);
  });

  it("returns non-null trackingStartDate in per-content analytics when views exist for other content", async () => {
    // View exists for a different article — tracking has started globally.
    const articleWithViews = await createArticle();
    const articleWithoutViews = await createArticle();
    await ContentViewModel.create({
      contentType: "article",
      articleId: articleWithViews.id,
      visitorKey: "tracking-global-visitor",
      viewedAt: new Date(),
    });

    // Article with views: trackingStartDate is set, totalViews is 1.
    const withViews = await adminAgent.get(
      `/api/admin/analytics/content/article/${articleWithViews.id}?days=30`,
    );
    expect(withViews.status).toBe(200);
    expect(withViews.body.trackingStartDate).not.toBeNull();
    expect(withViews.body.totalViews).toBe(1);

    // Article without views: trackingStartDate is still set (global), but
    // totalViews is 0 — this is a genuine zero-traffic period, not missing history.
    const withoutViews = await adminAgent.get(
      `/api/admin/analytics/content/article/${articleWithoutViews.id}?days=30`,
    );
    expect(withoutViews.status).toBe(200);
    expect(withoutViews.body.trackingStartDate).not.toBeNull();
    expect(withoutViews.body.totalViews).toBe(0);
  });

  it("does not fabricate historical view records or synthetic values", async () => {
    // The empty state must return real zeros, not synthetic back-filled rows.
    const empty = await adminAgent.get(
      "/api/admin/analytics/timeseries?start=2000-01-01T00:00:00.000Z&end=2000-01-03T00:00:00.000Z",
    );
    expect(empty.status).toBe(200);
    // All view buckets must be exactly 0 — not fabricated values.
    for (const point of empty.body.views as Array<{ date: string; count: number }>) {
      expect(point.count).toBe(0);
    }
    // trackingStartDate must be null (no views recorded at all in beforeEach).
    expect(empty.body.trackingStartDate).toBeNull();
  });

  it("returns null viewChangePercent when previous period baseline is zero", async () => {
    // Record a view only in the current period so the previous period has
    // zero views (zero baseline) and percentage change cannot be computed.
    const article = await createArticle();
    const now = new Date();
    await ContentViewModel.create({
      contentType: "article",
      articleId: article.id,
      visitorKey: "change-percent-visitor",
      viewedAt: now,
    });

    // Query with a short window around now so previous period has zero views.
    const start = new Date(now.getTime() - 2 * 60 * 1000); // 2 min ago
    const end = new Date(now.getTime() + 2 * 60 * 1000);   // 2 min ahead
    const query = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const overview = await adminAgent.get(
      `/api/admin/analytics/overview?${query}`,
    );
    expect(overview.status).toBe(200);
    expect(overview.body.comparison.viewChange).toBeGreaterThan(0);
    // When baseline is 0, percentage change must be null — not Infinity or NaN.
    expect(overview.body.comparison.viewChangePercent).toBeNull();
  });

  it("returns consistent engagement metrics with valid records alongside missing traffic history", async () => {
    // Likes and comments exist from before any views were recorded.
    // These valid non-traffic metrics must remain visible regardless of
    // whether trackingStartDate is null.
    const article = await createArticle();
    const guest = await createGuest();

    await GuestLikeModel.create({
      articleId: article.id,
      guestId: guest.id,
    });
    await CommentModel.create({
      articleId: article.id,
      guestId: guest.id,
      authorName: "Engagement Reader",
      body: "An approved engagement comment.",
      status: "approved",
    });

    const overview = await adminAgent.get(
      "/api/admin/analytics/overview?days=30",
    );
    expect(overview.status).toBe(200);
    // No views recorded, so trackingStartDate is null.
    expect(overview.body.trackingStartDate).toBeNull();
    expect(overview.body.totalViews).toBe(0);
    // Engagement metrics are still valid and non-zero.
    expect(overview.body.engagement.likes).toBeGreaterThan(0);
    expect(overview.body.engagement.approvedComments).toBeGreaterThan(0);
    // Engagement rate is null when views is 0 (division by zero prevented).
    expect(overview.body.engagement.engagementRate).toBeNull();
  });
});
