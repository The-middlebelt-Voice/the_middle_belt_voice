import { randomUUID } from "node:crypto";
import type { Sequelize } from "sequelize";
import { QueryTypes } from "sequelize";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMigrator } from "../src/database/migrator.js";
import { createSequelize } from "../src/database/sequelize.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  const databaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");

  if (!databaseName.toLowerCase().includes("test")) {
    throw new Error(
      "TEST_DATABASE_URL must point to a database whose name contains 'test'",
    );
  }
}

const describeDatabase = testDatabaseUrl ? describe : describe.skip;

const administratorRoleId = "00000000-0000-4000-8000-000000000001";

describeDatabase("database migrations and constraints", () => {
  let sequelize: Sequelize;

  async function createAdmin(): Promise<string> {
    const id = randomUUID();

    await sequelize.query(
      `INSERT INTO admin_users (id, email, password_hash, display_name, role_id)
       VALUES (?, ?, ?, ?, ?)`,
      {
        replacements: [
          id,
          `admin-${id}@example.test`,
          "test-only-password-hash",
          "Test Administrator",
          administratorRoleId,
        ],
      },
    );

    return id;
  }

  async function createCategory(): Promise<string> {
    const id = randomUUID();

    await sequelize.query(
      `INSERT INTO categories (id, name, slug)
       VALUES (?, ?, ?)`,
      { replacements: [id, "Test Category", `category-${id}`] },
    );

    return id;
  }

  async function createArticle(
    categoryId: string,
    options: { slug?: string; status?: string; publishedAt?: Date | null } = {},
  ): Promise<string> {
    const id = randomUUID();

    await sequelize.query(
      `INSERT INTO articles
        (id, title, slug, body, status, category_id, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      {
        replacements: [
          id,
          "Test article",
          options.slug ?? `article-${id}`,
          "Test article body.",
          options.status ?? "draft",
          categoryId,
          options.publishedAt ?? null,
        ],
      },
    );

    return id;
  }

  async function createGuest(): Promise<string> {
    const id = randomUUID();

    await sequelize.query(
      `INSERT INTO guests (id, token_hash, expires_at)
       VALUES (?, ?, ?)`,
      {
        replacements: [
          id,
          randomUUID().replace(/-/g, "").padEnd(64, "0").slice(0, 64),
          new Date(Date.now() + 86_400_000),
        ],
      },
    );

    return id;
  }

  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }

    sequelize = createSequelize(testDatabaseUrl, {
      logging: false,
      poolMax: 2,
    });

    await sequelize.authenticate();

    const migrator = createMigrator(sequelize);
    await migrator.down({ to: 0 });
    await migrator.up();
  }, 60_000);

  afterAll(async () => {
    if (!sequelize) {
      return;
    }

    await createMigrator(sequelize).down({ to: 0 });
    await sequelize.close();
  }, 60_000);

  it("creates every expected table and migration metadata", async () => {
    const rows = await sequelize.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'`,
      { type: QueryTypes.SELECT },
    );

    const tables = rows.map((row) => row.table_name);

    expect(tables).toEqual(
      expect.arrayContaining([
        "roles",
        "admin_users",
        "admin_sessions",
        "admin_password_reset_tokens",
        "media_assets",
        "categories",
        "tags",
        "articles",
        "article_tags",
        "magazine_editions",
        "guests",
        "guest_likes",
        "comments",
        "guest_conversations",
        "conversation_messages",
        "notifications",
        "email_subscriptions",
        "subscription_categories",
        "subscription_tokens",
        "email_suppressions",
        "audit_logs",
        "sequelize_meta",
      ]),
    );
  });

  it("seeds the expected administrative roles", async () => {
    const roles = await sequelize.query<{ name: string }>(
      `SELECT name FROM roles ORDER BY name`,
      { type: QueryTypes.SELECT },
    );

    expect(roles.map((role) => role.name)).toEqual([
      "administrator",
      "editor",
      "moderator",
    ]);
  });

  it("prevents duplicate article slugs", async () => {
    const categoryId = await createCategory();
    const slug = `duplicate-${randomUUID()}`;

    await createArticle(categoryId, { slug });

    await expect(createArticle(categoryId, { slug })).rejects.toThrow();
  });

  it("requires publication timestamps for published articles", async () => {
    const categoryId = await createCategory();

    await expect(
      createArticle(categoryId, { status: "published" }),
    ).rejects.toThrow();
  });

  it("cascades comments when an article is deleted", async () => {
    const categoryId = await createCategory();
    const articleId = await createArticle(categoryId);

    await sequelize.query(
      `INSERT INTO comments (article_id, author_name, body, status)
       VALUES (?, ?, ?, ?)`,
      {
        replacements: [articleId, "Test Reader", "A test comment.", "approved"],
      },
    );

    await sequelize.query(`DELETE FROM articles WHERE id = ?`, {
      replacements: [articleId],
    });

    const rows = await sequelize.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM comments WHERE article_id = ?`,
      { replacements: [articleId], type: QueryTypes.SELECT },
    );

    expect(rows[0]?.count).toBe("0");
  });

  it("defaults newly inserted comments to public visibility", async () => {
    const categoryId = await createCategory();
    const articleId = await createArticle(categoryId);

    await sequelize.query(
      `INSERT INTO comments (article_id, author_name, body, status)
       VALUES (?, ?, ?, ?)`,
      {
        replacements: [
          articleId,
          "Legacy Reader",
          "A pre-existing hidden comment.",
          "pending",
        ],
      },
    );

    await sequelize.query(
      `INSERT INTO comments (article_id, author_name, body)
       VALUES (?, ?, ?)`,
      {
        replacements: [
          articleId,
          "New Reader",
          "A newly submitted public comment.",
        ],
      },
    );

    const rows = await sequelize.query<{
      author_name: string;
      status: string;
    }>(
      `SELECT author_name, status FROM comments
       WHERE article_id = ?
       ORDER BY author_name`,
      { replacements: [articleId], type: QueryTypes.SELECT },
    );

    expect(rows).toEqual([
      { author_name: "Legacy Reader", status: "pending" },
      { author_name: "New Reader", status: "approved" },
    ]);
  });

  it("prevents duplicate likes from the same guest", async () => {
    const categoryId = await createCategory();
    const articleId = await createArticle(categoryId);
    const guestId = await createGuest();

    await sequelize.query(
      `INSERT INTO guest_likes (article_id, guest_id) VALUES (?, ?)`,
      { replacements: [articleId, guestId] },
    );

    await expect(
      sequelize.query(
        `INSERT INTO guest_likes (article_id, guest_id) VALUES (?, ?)`,
        { replacements: [articleId, guestId] },
      ),
    ).rejects.toThrow();
  });

  it("enforces normalized unique email subscriptions", async () => {
    const email = `reader-${randomUUID()}@example.test`;

    await sequelize.query(
      `INSERT INTO email_subscriptions (email, status, consent_at)
       VALUES (?, 'pending', ?)`,
      { replacements: [email, new Date()] },
    );

    await expect(
      sequelize.query(
        `INSERT INTO email_subscriptions (email, status, consent_at)
         VALUES (?, 'pending', ?)`,
        { replacements: [email.toUpperCase(), new Date()] },
      ),
    ).rejects.toThrow();

    await expect(
      sequelize.query(
        `INSERT INTO email_subscriptions (email, status, consent_at)
         VALUES (?, 'active', ?)`,
        { replacements: [`unverified-${randomUUID()}@example.test`, new Date()] },
      ),
    ).rejects.toThrow();
  });

  it("prevents duplicate notifications for the same recipient and key", async () => {
    const recipientId = await createAdmin();
    const dedupeKey = `comment-${randomUUID()}`;
    const insert = () =>
      sequelize.query(
        `INSERT INTO notifications
          (recipient_id, type, title, body, dedupe_key)
         VALUES (?, 'comment', 'New comment', 'A reader commented.', ?)`,
        { replacements: [recipientId, dedupeKey] },
      );

    await insert();
    await expect(insert()).rejects.toThrow();
  });

  it("rolls back multi-record transactions", async () => {
    const slug = `rolled-back-${randomUUID()}`;

    await expect(
      sequelize.transaction(async (transaction) => {
        await sequelize.query(
          `INSERT INTO categories (name, slug) VALUES (?, ?)`,
          { replacements: ["Rolled Back", slug], transaction },
        );

        throw new Error("force rollback");
      }),
    ).rejects.toThrow("force rollback");

    const rows = await sequelize.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM categories WHERE slug = ?`,
      { replacements: [slug], type: QueryTypes.SELECT },
    );

    expect(rows[0]?.count).toBe("0");
  });
});
