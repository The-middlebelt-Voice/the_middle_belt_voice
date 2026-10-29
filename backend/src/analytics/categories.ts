import { QueryTypes } from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import { Category } from "../models/index.js";
import type { AnalyticsPeriod } from "./period.js";

export const CATEGORY_SORTS = [
  "views",
  "engagement",
  "comments",
  "likes",
  "shares",
  "published_articles",
  "new_articles",
  "name",
] as const;
export type CategorySort = (typeof CATEGORY_SORTS)[number];

interface AggregateRow {
  id: string;
  count: number | string;
}

interface ContentCountRow {
  id: string;
  published_articles: number | string;
  new_articles: number | string;
}

function toCountMap(rows: AggregateRow[]): Map<string, number> {
  return new Map(rows.map((row) => [String(row.id), Number(row.count)]));
}

export async function getCategoryAnalytics(
  period: AnalyticsPeriod,
  sort: CategorySort,
  page: number,
  limit: number,
  categoryId?: string,
) {
  const replacements = {
    start: period.start,
    end: period.end,
    ...(categoryId ? { categoryId } : {}),
  };
  const categoryFilter = categoryId ? "AND a.category_id = :categoryId" : "";
  const sequelize = getSequelize();

  const [categories, contentRows, viewRows, likeRows, commentRows, shareRows] =
    await Promise.all([
      Category.findAll({
        attributes: ["id", "name", "slug", "isActive", "sortOrder"],
        ...(categoryId ? { where: { id: categoryId } } : {}),
        order: [
          ["sortOrder", "ASC"],
          ["name", "ASC"],
        ],
      }),
      sequelize.query(
        `
          SELECT a.category_id AS id,
                 COUNT(*)::int AS published_articles,
                 COUNT(*) FILTER (
                   WHERE a.published_at >= :start AND a.published_at < :end
                 )::int AS new_articles
          FROM articles a
          WHERE a.deleted_at IS NULL
            AND a.status = 'published'
            AND a.archived_at IS NULL
            AND a.published_at IS NOT NULL
            AND a.published_at <= now()
            ${categoryFilter}
          GROUP BY a.category_id
        `,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `
          SELECT a.category_id AS id, COUNT(*)::int AS count
          FROM content_views cv
          JOIN articles a ON a.id = cv.article_id
          WHERE cv.content_type = 'article'
            AND cv.viewed_at >= :start AND cv.viewed_at < :end
            AND a.deleted_at IS NULL
            AND a.status = 'published'
            AND a.archived_at IS NULL
            AND a.published_at IS NOT NULL
            AND a.published_at <= now()
            ${categoryFilter}
          GROUP BY a.category_id
        `,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `
          SELECT a.category_id AS id, COUNT(*)::int AS count
          FROM guest_likes gl
          JOIN articles a ON a.id = gl.article_id
          WHERE gl.created_at >= :start AND gl.created_at < :end
            AND a.deleted_at IS NULL
            AND a.status = 'published'
            AND a.archived_at IS NULL
            AND a.published_at IS NOT NULL
            AND a.published_at <= now()
            ${categoryFilter}
          GROUP BY a.category_id
        `,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `
          SELECT a.category_id AS id, COUNT(*)::int AS count
          FROM comments c
          JOIN articles a ON a.id = c.article_id
          WHERE c.status = 'approved'
            AND c.created_at >= :start AND c.created_at < :end
            AND a.deleted_at IS NULL
            AND a.status = 'published'
            AND a.archived_at IS NULL
            AND a.published_at IS NOT NULL
            AND a.published_at <= now()
            ${categoryFilter}
          GROUP BY a.category_id
        `,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `
          SELECT a.category_id AS id, COUNT(*)::int AS count
          FROM content_shares cs
          JOIN articles a ON a.id = cs.article_id
          WHERE cs.content_type = 'article'
            AND cs.shared_at >= :start AND cs.shared_at < :end
            AND a.deleted_at IS NULL
            AND a.status = 'published'
            AND a.archived_at IS NULL
            AND a.published_at IS NOT NULL
            AND a.published_at <= now()
            ${categoryFilter}
          GROUP BY a.category_id
        `,
        { replacements, type: QueryTypes.SELECT },
      ),
    ]);

  const contentById = new Map(
    (contentRows as unknown as ContentCountRow[]).map((row) => [
      String(row.id),
      {
        publishedArticles: Number(row.published_articles),
        newArticles: Number(row.new_articles),
      },
    ]),
  );
  const views = toCountMap(viewRows as unknown as AggregateRow[]);
  const likes = toCountMap(likeRows as unknown as AggregateRow[]);
  const comments = toCountMap(commentRows as unknown as AggregateRow[]);
  const shares = toCountMap(shareRows as unknown as AggregateRow[]);

  const rows = categories.map((category) => {
    const content = contentById.get(category.id);
    const categoryViews = views.get(category.id) ?? 0;
    const categoryLikes = likes.get(category.id) ?? 0;
    const categoryComments = comments.get(category.id) ?? 0;
    const categoryShares = shares.get(category.id) ?? 0;
    const engagementActions =
      categoryLikes + categoryComments + categoryShares;

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      isActive: category.isActive,
      publishedArticles: content?.publishedArticles ?? 0,
      newArticles: content?.newArticles ?? 0,
      views: categoryViews,
      likes: categoryLikes,
      comments: categoryComments,
      shares: categoryShares,
      engagementActions,
      engagementRate:
        categoryViews > 0
          ? Math.round((engagementActions / categoryViews) * 1000) / 10
          : null,
    };
  });

  rows.sort((left, right) => {
    if (sort === "name") {
      return left.name.localeCompare(right.name);
    }

    const leftValue =
      sort === "published_articles"
        ? left.publishedArticles
        : sort === "new_articles"
          ? left.newArticles
          : sort === "engagement"
            ? left.engagementActions
            : sort === "comments"
              ? left.comments
              : sort === "likes"
                ? left.likes
                : sort === "shares"
                  ? left.shares
                  : left.views;
    const rightValue =
      sort === "published_articles"
        ? right.publishedArticles
        : sort === "new_articles"
          ? right.newArticles
          : sort === "engagement"
            ? right.engagementActions
            : sort === "comments"
              ? right.comments
              : sort === "likes"
                ? right.likes
                : sort === "shares"
                  ? right.shares
                  : right.views;

    return rightValue - leftValue || left.name.localeCompare(right.name);
  });

  const total = rows.length;
  const offset = (page - 1) * limit;
  const pageRows = rows.slice(offset, offset + limit);

  return {
    period: {
      start: period.start.toISOString(),
      end: period.end.toISOString(),
      days: period.days,
      granularity: period.granularity,
    },
    categories: pageRows,
    meta: {
      page,
      limit,
      total,
      hasMore: offset + limit < total,
      sort,
    },
  };
}

export async function getCategoryPerformance(
  categoryId: string,
  period: AnalyticsPeriod,
) {
  const result = await getCategoryAnalytics(period, "views", 1, 1, categoryId);
  return result.categories[0] ?? null;
}
