import "../models/index.js";
import {
  literal,
  Op,
  type Includeable,
  type Order,
  type Transaction,
  type WhereOptions,
} from "sequelize";
import type { z } from "zod";
import { recordAuditEvent } from "../auth/audit-service.js";
import { getSequelize } from "../database/sequelize.js";
import { ApiError } from "../errors/api-error.js";
import { AdminUser } from "../models/admin-user.js";
import { Article, type ArticleFormat } from "../models/article.js";
import { ArticleTag } from "../models/article-tag.js";
import { Category } from "../models/category.js";
import { MediaAsset } from "../models/media-asset.js";
import { Tag } from "../models/tag.js";
import {
  deleteMediaAssetIfUnreferenced,
} from "../media/media-service.js";
import {
  revalidateSafely,
  type ContentRevalidator,
} from "./revalidation.js";
import {
  sanitizeArticleBody,
  createSlug,
  normalizeDisplayName,
} from "./text.js";
import {
  createArticleSchema,
  scheduleArticleSchema,
  updateArticleSchema,
} from "./validation.js";

export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type ScheduleArticleInput = z.infer<typeof scheduleArticleSchema>;

export interface ArticleServiceOptions {
  revalidator?: ContentRevalidator;
}

interface ArticleWriteOptions extends ArticleServiceOptions {
  actorId: string;
  requestId?: string;
}

export interface AdminArticleListQuery {
  status?: string;
  limit: number;
  offset: number;
}

export type PublicArticleSort = "newest" | "oldest" | "relevance";

export interface PublicArticleListQuery {
  q?: string;
  category?: string;
  tag?: string;
  format?: ArticleFormat;
  sort?: PublicArticleSort;
  page: number;
  limit: number;
}

export interface PublicArticleListResult {
  articles: Article[];
  total: number;
  sort: PublicArticleSort;
}

const adminArticleIncludes: Includeable[] = [
  {
    model: Category,
    as: "category",
    required: false,
  },
  {
    model: AdminUser,
    as: "author",
    required: false,
    attributes: ["id", "displayName"],
  },
  {
    model: MediaAsset,
    as: "featuredMedia",
    required: false,
  },
  {
    model: Tag,
    as: "tags",
    through: { attributes: [] },
    required: false,
  },
];

/**
 * Tables that hold rows pointing at an article.
 *
 * Every one of these has an `ON DELETE CASCADE` foreign key in the schema, but
 * they are listed explicitly so a permanent article deletion can clean them
 * up without relying on database-level cascade behaviour.
 */
const ARTICLE_DEPENDENT_TABLES = [
  { table: "article_tags", column: "article_id" },
  { table: "guest_likes", column: "article_id" },
  { table: "comments", column: "article_id" },
  { table: "article_alerts_sent", column: "article_id" },
  { table: "content_views", column: "article_id" },
  { table: "content_shares", column: "article_id" },
] as const;

const ARTICLE_SEARCH_VECTOR_SQL = `(
  setweight(to_tsvector('english', coalesce("Article"."title", '')), 'A') ||
  setweight(to_tsvector('english', coalesce("Article"."excerpt", '')), 'B') ||
  setweight(to_tsvector('english', coalesce("Article"."body", '')), 'C')
)`;

function buildPublicArticleIncludes(categorySlug?: string): Includeable[] {
  return [
    {
      model: Category,
      as: "category",
      required: true,
      where: {
        isActive: true,
        ...(categorySlug ? { slug: categorySlug } : {}),
      },
      attributes: ["id", "name", "slug"],
    },
    {
      model: MediaAsset,
      as: "featuredMedia",
      required: false,
    },
    {
      model: Tag,
      as: "tags",
      through: { attributes: [] },
      required: false,
    },
  ];
}

const publicArticleIncludes = buildPublicArticleIncludes();

function resolvePublicArticleSort(
  query: PublicArticleListQuery,
): PublicArticleSort {
  if (query.sort === "relevance") {
    return query.q ? "relevance" : "newest";
  }

  return query.sort ?? (query.q ? "relevance" : "newest");
}

function buildPublicArticleWhere(
  query: PublicArticleListQuery,
): WhereOptions<Article>[] {
  const sequelize = getSequelize();
  const conditions: WhereOptions<Article>[] = [
    {
      status: "published",
      archivedAt: null,
      publishedAt: { [Op.lte]: new Date() },
    },
  ];

  if (query.format) {
    conditions.push({ format: query.format });
  }

  if (query.q) {
    const escapedQuery = sequelize.escape(query.q);

    conditions.push(
      literal(
        `${ARTICLE_SEARCH_VECTOR_SQL} @@ websearch_to_tsquery('english', ${escapedQuery})`,
      ),
    );
  }

  if (query.tag) {
    const escapedTag = sequelize.escape(query.tag);

    conditions.push(
      literal(
        `EXISTS (
          SELECT 1
          FROM "article_tags" AS "filter_article_tags"
          INNER JOIN "tags" AS "filter_tags"
            ON "filter_tags"."id" = "filter_article_tags"."tag_id"
          WHERE "filter_article_tags"."article_id" = "Article"."id"
            AND "filter_tags"."slug" = ${escapedTag}
        )`,
      ),
    );
  }

  return conditions;
}

function buildPublicArticleOrder(
  query: PublicArticleListQuery,
  sort: PublicArticleSort,
): Order {
  const order: Order = [];

  if (sort === "relevance" && query.q) {
    const escapedQuery = getSequelize().escape(query.q);

    order.push([
      literal(
        `ts_rank(${ARTICLE_SEARCH_VECTOR_SQL}, websearch_to_tsquery('english', ${escapedQuery}))`,
      ),
      "DESC",
    ]);
  }

  if (sort === "oldest") {
    order.push(["publishedAt", "ASC"], ["id", "ASC"]);
  } else {
    order.push(["publishedAt", "DESC"], ["id", "DESC"]);
  }

  return order;
}

export function articleRevalidationTags(
  articleId: string,
  categoryIds: string[],
): string[] {
  return [
    "articles",
    "categories",
    `article:${articleId}`,
    ...categoryIds.map((categoryId) => `category:${categoryId}`),
  ];
}

async function loadAdminArticle(id: string): Promise<Article> {
  const article = await Article.findByPk(id, {
    include: adminArticleIncludes,
  });

  if (!article) {
    throw new ApiError(
      404,
      "ARTICLE_NOT_FOUND",
      "The requested article was not found.",
    );
  }

  return article;
}

async function findLockedArticle(
  id: string,
  transaction: Transaction,
): Promise<Article> {
  const article = await Article.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!article) {
    throw new ApiError(
      404,
      "ARTICLE_NOT_FOUND",
      "The requested article was not found.",
    );
  }

  return article;
}

async function assertCategoryActive(
  categoryId: string,
  transaction: Transaction,
): Promise<Category> {
  const category = await Category.findByPk(categoryId, { transaction });

  if (!category) {
    throw new ApiError(
      400,
      "INVALID_CATEGORY",
      "Select a valid article category.",
    );
  }

  if (!category.isActive) {
    throw new ApiError(
      409,
      "CATEGORY_INACTIVE",
      "The selected category is archived.",
    );
  }

  return category;
}

async function assertFeaturedMediaExists(
  mediaId: string,
  transaction: Transaction,
): Promise<MediaAsset> {
  const media = await MediaAsset.findByPk(mediaId, { transaction });

  if (!media) {
    throw new ApiError(
      400,
      "INVALID_FEATURED_MEDIA",
      "Select a valid featured media asset.",
    );
  }

  return media;
}

async function assertArticleSlugAvailable(
  slug: string,
  transaction: Transaction,
  excludeId?: string,
): Promise<void> {
  const existing = await Article.findOne({
    where: {
      slug,
      ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
    },
    transaction,
    paranoid: false,
  });

  if (existing) {
    throw new ApiError(
      409,
      "ARTICLE_SLUG_EXISTS",
      "An article with this URL slug already exists.",
    );
  }
}

async function resolveArticleTags(
  tagNames: string[],
  transaction: Transaction,
): Promise<Tag[]> {
  const names: string[] = [];
  const seenNames = new Set<string>();

  for (const rawName of tagNames) {
    const name = normalizeDisplayName(rawName);
    const key = name.toLowerCase();

    if (!name || seenNames.has(key)) {
      continue;
    }

    seenNames.add(key);
    names.push(name);
  }

  const tags: Tag[] = [];

  for (const name of names) {
    const slug = createSlug(name, "tag", 100);
    const [tag] = await Tag.findOrCreate({
      where: { slug },
      defaults: { name, slug },
      transaction,
    });

    if (!tags.some((existing) => existing.id === tag.id)) {
      tags.push(tag);
    }
  }

  return tags;
}

async function replaceArticleTags(
  articleId: string,
  tagNames: string[],
  transaction: Transaction,
): Promise<void> {
  const tags = await resolveArticleTags(tagNames, transaction);

  await ArticleTag.destroy({
    where: { articleId },
    transaction,
  });

  if (tags.length > 0) {
    await ArticleTag.bulkCreate(
      tags.map((tag) => ({ articleId, tagId: tag.id })),
      { transaction },
    );
  }
}

export async function assertArticleReadyForPublication(
  article: Article,
  transaction: Transaction,
): Promise<void> {
  await assertCategoryActive(article.categoryId, transaction);

  if (!sanitizeArticleBody(article.body)) {
    throw new ApiError(
      409,
      "ARTICLE_NOT_READY",
      "Add readable article content before publishing.",
    );
  }

  if (article.featuredMediaId) {
    const media = await MediaAsset.findByPk(article.featuredMediaId, {
      transaction,
    });

    if (
      !media ||
      media.visibility !== "public" ||
      media.kind !== "image"
    ) {
      throw new ApiError(
        409,
        "ARTICLE_NOT_READY",
        "The featured media must be a public image before publishing.",
      );
    }
  }
}

export async function listAdminArticles(
  query: AdminArticleListQuery,
): Promise<{ articles: Article[]; total: number }> {
  const where = query.status ? { status: query.status } : undefined;

  const { rows, count } = await Article.findAndCountAll({
    where,
    include: adminArticleIncludes,
    order: [
      ["updatedAt", "DESC"],
      ["id", "DESC"],
    ],
    limit: query.limit,
    offset: query.offset,
    distinct: true,
  });

  return { articles: rows, total: count };
}

export async function getAdminArticle(id: string): Promise<Article> {
  return loadAdminArticle(id);
}

export async function createArticle(
  input: CreateArticleInput,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();
  const body = sanitizeArticleBody(input.body);

  if (!body) {
    throw new ApiError(
      400,
      "INVALID_ARTICLE_BODY",
      "Add readable article content.",
    );
  }

  const slug = input.slug ?? createSlug(input.title, "article", 320);

  const created = await sequelize.transaction(async (transaction) => {
    await assertCategoryActive(input.categoryId, transaction);

    if (input.featuredMediaId) {
      await assertFeaturedMediaExists(input.featuredMediaId, transaction);
    }

    await assertArticleSlugAvailable(slug, transaction);

    const article = await Article.create(
      {
        title: input.title,
        slug,
        excerpt: input.excerpt ?? null,
        body,
        status: "draft",
        format: input.format,
        categoryId: input.categoryId,
        authorId: options.actorId,
        byline: input.byline ?? null,
        featuredMediaId: input.featuredMediaId ?? null,
        editorialNotes: input.editorialNotes ?? null,
        sourceReferences: input.sourceReferences,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        canonicalUrl: input.canonicalUrl ?? null,
      },
      { transaction },
    );

    await replaceArticleTags(article.id, input.tags, transaction);

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.created",
      entityType: "article",
      entityId: article.id,
      metadata: {
        title: article.title,
        slug: article.slug,
        status: article.status,
      },
      requestId: options.requestId,
      transaction,
    });

    return article;
  });

  return loadAdminArticle(created.id);
}

export async function updateArticle(
  id: string,
  input: UpdateArticleInput,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (article.status === "archived") {
      throw new ApiError(
        409,
        "ARTICLE_ARCHIVED",
        "Restore the article from the archive before editing it.",
      );
    }

    const changedFields: string[] = [];
    const categoryIds = new Set<string>([article.categoryId]);
    const previousSlug = article.slug;

    if (input.categoryId !== undefined) {
      const category = await assertCategoryActive(
        input.categoryId,
        transaction,
      );

      if (category.id !== article.categoryId) {
        article.categoryId = category.id;
        categoryIds.add(category.id);
        changedFields.push("categoryId");
      }
    }

    if (input.featuredMediaId !== undefined) {
      if (input.featuredMediaId) {
        const media = await assertFeaturedMediaExists(
          input.featuredMediaId,
          transaction,
        );

        if (
          article.status === "published" &&
          (media.visibility !== "public" || media.kind !== "image")
        ) {
          throw new ApiError(
            409,
            "ARTICLE_NOT_READY",
            "The featured media must be a public image before publishing.",
          );
        }
      }

      if (input.featuredMediaId !== article.featuredMediaId) {
        article.featuredMediaId = input.featuredMediaId;
        changedFields.push("featuredMediaId");
      }
    }

    if (input.slug !== undefined && input.slug !== article.slug) {
      await assertArticleSlugAvailable(input.slug, transaction, id);
      article.slug = input.slug;
      changedFields.push("slug");
    }

    if (input.title !== undefined && input.title !== article.title) {
      article.title = input.title;
      changedFields.push("title");
    }

    if (input.excerpt !== undefined && input.excerpt !== article.excerpt) {
      article.excerpt = input.excerpt;
      changedFields.push("excerpt");
    }

    if (input.body !== undefined) {
      const body = sanitizeArticleBody(input.body);

      if (!body) {
        throw new ApiError(
          400,
          "INVALID_ARTICLE_BODY",
          "Add readable article content.",
        );
      }

      if (body !== article.body) {
        article.body = body;
        changedFields.push("body");
      }
    }

    if (input.format !== undefined && input.format !== article.format) {
      article.format = input.format;
      changedFields.push("format");
    }

    if (input.byline !== undefined && input.byline !== article.byline) {
      article.byline = input.byline;
      changedFields.push("byline");
    }

    if (
      input.editorialNotes !== undefined &&
      input.editorialNotes !== article.editorialNotes
    ) {
      article.editorialNotes = input.editorialNotes;
      changedFields.push("editorialNotes");
    }

    if (input.sourceReferences !== undefined) {
      const currentReferences = JSON.stringify(article.sourceReferences);
      const nextReferences = JSON.stringify(input.sourceReferences);

      if (currentReferences !== nextReferences) {
        article.sourceReferences = input.sourceReferences;
        changedFields.push("sourceReferences");
      }
    }

    if (input.seoTitle !== undefined && input.seoTitle !== article.seoTitle) {
      article.seoTitle = input.seoTitle;
      changedFields.push("seoTitle");
    }

    if (
      input.seoDescription !== undefined &&
      input.seoDescription !== article.seoDescription
    ) {
      article.seoDescription = input.seoDescription;
      changedFields.push("seoDescription");
    }

    if (
      input.canonicalUrl !== undefined &&
      input.canonicalUrl !== article.canonicalUrl
    ) {
      article.canonicalUrl = input.canonicalUrl;
      changedFields.push("canonicalUrl");
    }

    if (input.tags !== undefined) {
      await replaceArticleTags(id, input.tags, transaction);
      changedFields.push("tags");
    }

    if (changedFields.length === 0) {
      return { articleId: article.id, categoryIds: [], changed: false };
    }

    if (article.changed()) {
      await article.save({ transaction });
    } else {
      article.setDataValue("updatedAt", new Date());
      await article.save({ transaction });
    }

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.updated",
      entityType: "article",
      entityId: article.id,
      metadata: {
        fields: changedFields,
        status: article.status,
        slug: article.slug,
        ...(previousSlug !== article.slug
          ? { previousSlug }
          : {}),
      },
      requestId: options.requestId,
      transaction,
    });

    return {
      articleId: article.id,
      categoryIds: [...categoryIds],
      changed: true,
    };
  });

  if (!result.changed) {
    return loadAdminArticle(result.articleId);
  }

  const article = await loadAdminArticle(result.articleId);

  await revalidateSafely(
    options.revalidator,
    articleRevalidationTags(article.id, result.categoryIds),
    options.requestId,
  );

  return article;
}

export async function submitArticleForReview(
  id: string,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();

  await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (article.status === "review") {
      return;
    }

    if (article.status !== "draft") {
      throw new ApiError(
        409,
        "ARTICLE_STATE_INVALID",
        "Only draft articles can be submitted for review.",
      );
    }

    const previousStatus = article.status;
    article.status = "review";
    await article.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.review_requested",
      entityType: "article",
      entityId: article.id,
      metadata: {
        previousStatus,
        status: article.status,
      },
      requestId: options.requestId,
      transaction,
    });
  });

  return loadAdminArticle(id);
}

export async function scheduleArticle(
  id: string,
  input: ScheduleArticleInput,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();
  const scheduledFor = new Date(input.scheduledFor);

  if (
    Number.isNaN(scheduledFor.getTime()) ||
    scheduledFor.getTime() <= Date.now()
  ) {
    throw new ApiError(
      400,
      "INVALID_SCHEDULE_TIME",
      "Choose a publication time in the future.",
    );
  }

  await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (!["draft", "review", "scheduled"].includes(article.status)) {
      throw new ApiError(
        409,
        "ARTICLE_STATE_INVALID",
        "This article cannot be scheduled from its current state.",
      );
    }

    await assertArticleReadyForPublication(article, transaction);

    const previousStatus = article.status;
    article.status = "scheduled";
    article.scheduledFor = scheduledFor;
    article.publishedAt = null;
    article.archivedAt = null;
    await article.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.scheduled",
      entityType: "article",
      entityId: article.id,
      metadata: {
        previousStatus,
        status: article.status,
        scheduledFor: scheduledFor.toISOString(),
      },
      requestId: options.requestId,
      transaction,
    });
  });

  return loadAdminArticle(id);
}

export async function publishArticle(
  id: string,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (article.status === "published") {
      throw new ApiError(
        409,
        "ARTICLE_ALREADY_PUBLISHED",
        "The article is already published.",
      );
    }

    if (article.status === "archived") {
      throw new ApiError(
        409,
        "ARTICLE_ARCHIVED",
        "Restore the article from the archive before publishing it.",
      );
    }

    await assertArticleReadyForPublication(article, transaction);

    const previousStatus = article.status;
    const publishedAt = new Date();
    article.status = "published";
    article.publishedAt = publishedAt;
    article.scheduledFor = null;
    article.archivedAt = null;
    await article.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.published",
      entityType: "article",
      entityId: article.id,
      metadata: {
        previousStatus,
        status: article.status,
        categoryId: article.categoryId,
        publishedAt: publishedAt.toISOString(),
      },
      requestId: options.requestId,
      transaction,
    });

    return {
      articleId: article.id,
      categoryIds: [article.categoryId],
    };
  });

  const article = await loadAdminArticle(result.articleId);

  await revalidateSafely(
    options.revalidator,
    articleRevalidationTags(article.id, result.categoryIds),
    options.requestId,
  );

  return article;
}

export async function unpublishArticle(
  id: string,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (article.status !== "published") {
      throw new ApiError(
        409,
        "ARTICLE_STATE_INVALID",
        "Only published articles can be unpublished.",
      );
    }

    const previousStatus = article.status;
    article.status = "draft";
    article.publishedAt = null;
    article.scheduledFor = null;
    await article.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.unpublished",
      entityType: "article",
      entityId: article.id,
      metadata: {
        previousStatus,
        status: article.status,
      },
      requestId: options.requestId,
      transaction,
    });

    return {
      articleId: article.id,
      categoryIds: [article.categoryId],
    };
  });

  const article = await loadAdminArticle(result.articleId);

  await revalidateSafely(
    options.revalidator,
    articleRevalidationTags(article.id, result.categoryIds),
    options.requestId,
  );

  return article;
}

export async function archiveArticle(
  id: string,
  options: ArticleWriteOptions,
): Promise<Article> {
  const sequelize = getSequelize();

  const result = await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);

    if (article.status === "archived") {
      return {
        articleId: article.id,
        categoryIds: [article.categoryId],
        changed: false,
      };
    }

    const previousStatus = article.status;
    const archivedAt = new Date();
    article.status = "archived";
    article.archivedAt = archivedAt;
    article.scheduledFor = null;
    await article.save({ transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.archived",
      entityType: "article",
      entityId: article.id,
      metadata: {
        previousStatus,
        status: article.status,
        archivedAt: archivedAt.toISOString(),
      },
      requestId: options.requestId,
      transaction,
    });

    return {
      articleId: article.id,
      categoryIds: [article.categoryId],
      changed: true,
    };
  });

  if (result.changed) {
    await revalidateSafely(
      options.revalidator,
      articleRevalidationTags(result.articleId, result.categoryIds),
      options.requestId,
    );
  }

  return loadAdminArticle(result.articleId);
}

export async function listPublicArticles(
  query: PublicArticleListQuery,
): Promise<PublicArticleListResult> {
  const sort = resolvePublicArticleSort(query);
  const { rows, count } = await Article.findAndCountAll({
    where: { [Op.and]: buildPublicArticleWhere(query) },
    include: buildPublicArticleIncludes(query.category),
    order: buildPublicArticleOrder(query, sort),
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    distinct: true,
  });

  return {
    articles: rows,
    total: count,
    sort,
  };
}

export async function getPublicArticleBySlug(
  slug: string,
): Promise<Article> {
  const article = await Article.findOne({
    where: {
      slug,
      status: "published",
      archivedAt: null,
      publishedAt: { [Op.lte]: new Date() },
    },
    include: publicArticleIncludes,
  });

  if (!article) {
    throw new ApiError(
      404,
      "ARTICLE_NOT_FOUND",
      "The requested article was not found.",
    );
  }

  return article;
}

export async function deleteArticle(
  id: string,
  options: ArticleWriteOptions,
): Promise<{ id: string }> {
  const sequelize = getSequelize();

  let featuredMediaId: string | null = null;

  const result = await sequelize.transaction(async (transaction) => {
    const article = await findLockedArticle(id, transaction);
    const articleId = article.id;
    const categoryId = article.categoryId;
    featuredMediaId = article.featuredMediaId ?? null;
    const snapshot = {
      title: article.title,
      slug: article.slug,
      previousStatus: article.status,
    };

    // Remove every row that points at this article. The schema declares
    // ON DELETE CASCADE for all of these, but the rows are removed explicitly
    // so the deletion behaves identically on databases where the cascade was
    // never applied, and so no orphan rows survive a hard delete.
    for (const dependent of ARTICLE_DEPENDENT_TABLES) {
      await sequelize.query(
        `DELETE FROM "${dependent.table}" WHERE "${dependent.column}" = :articleId`,
        { replacements: { articleId }, transaction },
      );
    }

    // force: true performs a hard delete. The models are paranoid, so a plain
    // destroy() would only set deleted_at and leave the row (and its slug)
    // in place — which does not match "this cannot be undone".
    await article.destroy({ force: true, transaction });

    await recordAuditEvent({
      actorId: options.actorId,
      action: "article.deleted",
      entityType: "article",
      entityId: articleId,
      metadata: snapshot,
      requestId: options.requestId,
      transaction,
    });

    return { articleId, categoryId };
  });

  await revalidateSafely(
    options.revalidator,
    articleRevalidationTags(result.articleId, [result.categoryId]),
    options.requestId,
  );

  // Remove the attached featured-media file from storage when it is no longer
  // referenced by any article or magazine. A shared file is intentionally left
  // in place so other content is not broken.
  if (featuredMediaId) {
    await deleteMediaAssetIfUnreferenced(featuredMediaId).catch(() => undefined);
  }

  return { id: result.articleId };
}
