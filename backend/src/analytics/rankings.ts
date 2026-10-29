import { Op, QueryTypes, col, fn } from "sequelize";
import { getSequelize } from "../database/sequelize.js";
import {
  Article,
  Category,
  Comment,
  ContentShare,
  ContentView,
  GuestLike,
  MagazineEdition,
} from "../models/index.js";
import {
  isEligibleArticle,
  isEligibleMagazine,
} from "./content-eligibility.js";
import type { AnalyticsPeriod } from "./period.js";

export const RANKING_METRICS = [
  "views",
  "likes",
  "comments",
  "shares",
  "engagement",
  "engagement_rate",
] as const;
export type RankingMetric = (typeof RANKING_METRICS)[number];

export const RANKING_CONTENT_TYPES = ["all", "article", "magazine"] as const;
export type RankingContentType = (typeof RANKING_CONTENT_TYPES)[number];

export interface RankingEntry {
  id: string;
  title: string;
  slug: string;
  issueNumber: string | null;
  publishedAt: string | null;
  category: { id: string; name: string; slug: string } | null;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementActions: number;
  engagementRate: number | null;
  score: number;
}

interface RankRow {
  content_id: string;
  score: number | string;
}

interface EventAggregateRow {
  id: string;
  count: number | string;
}

const ARTICLE_ELIGIBLE = `a.status = 'published'
  AND a.archived_at IS NULL
  AND a.published_at IS NOT NULL
  AND a.published_at <= now()
  AND a.deleted_at IS NULL`;

const MAGAZINE_ELIGIBLE = `m.status = 'published'
  AND m.published_at IS NOT NULL
  AND m.published_at <= now()
  AND m.deleted_at IS NULL`;

function singleMetricQuery(
  contentType: "article" | "magazine",
  metric: "views" | "likes" | "comments" | "shares",
): string | null {
  if (contentType === "magazine" && (metric === "likes" || metric === "comments")) {
    return null;
  }

  if (metric === "views") {
    const idColumn = contentType === "article" ? "cv.article_id" : "cv.magazine_id";
    const contentCondition =
      contentType === "article"
        ? "cv.content_type = 'article'"
        : "cv.content_type = 'magazine'";
    const join =
      contentType === "article"
        ? `JOIN articles a ON a.id = cv.article_id`
        : `JOIN magazine_editions m ON m.id = cv.magazine_id`;
    const eligible =
      contentType === "article" ? ARTICLE_ELIGIBLE : MAGAZINE_ELIGIBLE;

    return `
      SELECT ${idColumn} AS content_id, COUNT(*)::int AS score
      FROM content_views cv
      ${join}
      WHERE ${contentCondition}
        AND cv.viewed_at >= :start AND cv.viewed_at < :end
        AND ${idColumn} IS NOT NULL
        AND ${eligible}
      GROUP BY ${idColumn}
      ORDER BY score DESC, content_id ASC
      LIMIT :fetchLimit OFFSET :offset
    `;
  }

  if (metric === "shares") {
    const idColumn =
      contentType === "article" ? "cs.article_id" : "cs.magazine_id";
    const contentCondition =
      contentType === "article"
        ? "cs.content_type = 'article'"
        : "cs.content_type = 'magazine'";
    const join =
      contentType === "article"
        ? `JOIN articles a ON a.id = cs.article_id`
        : `JOIN magazine_editions m ON m.id = cs.magazine_id`;
    const eligible =
      contentType === "article" ? ARTICLE_ELIGIBLE : MAGAZINE_ELIGIBLE;

    return `
      SELECT ${idColumn} AS content_id, COUNT(*)::int AS score
      FROM content_shares cs
      ${join}
      WHERE ${contentCondition}
        AND cs.shared_at >= :start AND cs.shared_at < :end
        AND ${idColumn} IS NOT NULL
        AND ${eligible}
      GROUP BY ${idColumn}
      ORDER BY score DESC, content_id ASC
      LIMIT :fetchLimit OFFSET :offset
    `;
  }

  if (metric === "likes") {
    return `
      SELECT gl.article_id AS content_id, COUNT(*)::int AS score
      FROM guest_likes gl
      JOIN articles a ON a.id = gl.article_id
      WHERE gl.created_at >= :start AND gl.created_at < :end
        AND gl.article_id IS NOT NULL
        AND ${ARTICLE_ELIGIBLE}
      GROUP BY gl.article_id
      ORDER BY score DESC, content_id ASC
      LIMIT :fetchLimit OFFSET :offset
    `;
  }

  return `
    SELECT c.article_id AS content_id, COUNT(*)::int AS score
    FROM comments c
    JOIN articles a ON a.id = c.article_id
    WHERE c.status = 'approved'
      AND c.created_at >= :start AND c.created_at < :end
      AND ${ARTICLE_ELIGIBLE}
    GROUP BY c.article_id
    ORDER BY score DESC, content_id ASC
    LIMIT :fetchLimit OFFSET :offset
  `;
}

function articleEventUnion(): string {
  return `
    SELECT gl.article_id AS content_id
    FROM guest_likes gl
    JOIN articles a ON a.id = gl.article_id
    WHERE gl.created_at >= :start AND gl.created_at < :end
      AND ${ARTICLE_ELIGIBLE}
    UNION ALL
    SELECT c.article_id AS content_id
    FROM comments c
    JOIN articles a ON a.id = c.article_id
    WHERE c.status = 'approved'
      AND c.created_at >= :start AND c.created_at < :end
      AND ${ARTICLE_ELIGIBLE}
    UNION ALL
    SELECT cs.article_id AS content_id
    FROM content_shares cs
    JOIN articles a ON a.id = cs.article_id
    WHERE cs.content_type = 'article'
      AND cs.shared_at >= :start AND cs.shared_at < :end
      AND ${ARTICLE_ELIGIBLE}
  `;
}

function magazineEventUnion(): string {
  return `
    SELECT cs.magazine_id AS content_id
    FROM content_shares cs
    JOIN magazine_editions m ON m.id = cs.magazine_id
    WHERE cs.content_type = 'magazine'
      AND cs.shared_at >= :start AND cs.shared_at < :end
      AND ${MAGAZINE_ELIGIBLE}
  `;
}

function engagementQuery(contentType: "article" | "magazine"): string {
  const eventUnion =
    contentType === "article" ? articleEventUnion() : magazineEventUnion();

  return `
    SELECT events.content_id, COUNT(*)::int AS score
    FROM (${eventUnion}) events
    GROUP BY events.content_id
    ORDER BY score DESC, content_id ASC
    LIMIT :fetchLimit OFFSET :offset
  `;
}

function engagementRateQuery(contentType: "article" | "magazine"): string {
  const article = contentType === "article";
  const idColumn = article ? "cv.article_id" : "cv.magazine_id";
  const contentCondition = article
    ? "cv.content_type = 'article'"
    : "cv.content_type = 'magazine'";
  const contentJoin = article
    ? `JOIN articles a ON a.id = cv.article_id`
    : `JOIN magazine_editions m ON m.id = cv.magazine_id`;
  const eligible = article ? ARTICLE_ELIGIBLE : MAGAZINE_ELIGIBLE;
  const eventUnion = article ? articleEventUnion() : magazineEventUnion();

  return `
    SELECT views.content_id,
           ROUND(
             (COALESCE(engagement.total, 0)::numeric * 100 / views.views),
             1
           )::float AS score
    FROM (
      SELECT ${idColumn} AS content_id, COUNT(*)::int AS views
      FROM content_views cv
      ${contentJoin}
      WHERE ${contentCondition}
        AND cv.viewed_at >= :start AND cv.viewed_at < :end
        AND ${idColumn} IS NOT NULL
        AND ${eligible}
      GROUP BY ${idColumn}
    ) views
    LEFT JOIN (
      SELECT events.content_id, COUNT(*)::int AS total
      FROM (${eventUnion}) events
      GROUP BY events.content_id
    ) engagement ON engagement.content_id = views.content_id
    WHERE views.views > 0
    ORDER BY score DESC, views.content_id ASC
    LIMIT :fetchLimit OFFSET :offset
  `;
}

async function rankContentIds(
  contentType: "article" | "magazine",
  metric: RankingMetric,
  period: AnalyticsPeriod,
  fetchLimit: number,
  offset: number,
): Promise<RankRow[]> {
  const sql =
    metric === "engagement"
      ? engagementQuery(contentType)
      : metric === "engagement_rate"
        ? engagementRateQuery(contentType)
        : singleMetricQuery(contentType, metric);

  if (!sql) return [];

  const rows = await getSequelize().query(sql, {
    replacements: {
      start: period.start,
      end: period.end,
      fetchLimit,
      offset,
    },
    type: QueryTypes.SELECT,
  });

  return rows as unknown as RankRow[];
}

export async function loadContentMetrics(
  contentType: "article" | "magazine",
  ids: string[],
  period: AnalyticsPeriod,
) {
  if (ids.length === 0) {
    return {
      views: new Map<string, number>(),
      likes: new Map<string, number>(),
      comments: new Map<string, number>(),
      shares: new Map<string, number>(),
    };
  }

  const timeRange = { [Op.gte]: period.start, [Op.lt]: period.end };
  const contentWhere =
    contentType === "article"
      ? { contentType: "article" as const, articleId: { [Op.in]: ids } }
      : { contentType: "magazine" as const, magazineId: { [Op.in]: ids } };

  const [viewRows, shareRows, likeRows, commentRows] = await Promise.all([
    ContentView.findAll({
      where: { ...contentWhere, viewedAt: timeRange },
      attributes: [
        [
          col(contentType === "article" ? "article_id" : "magazine_id"),
          "id",
        ],
        [fn("count", "*"), "count"],
      ],
      group: [col(contentType === "article" ? "article_id" : "magazine_id")],
      raw: true,
    }),
    ContentShare.findAll({
      where: { ...contentWhere, sharedAt: timeRange },
      attributes: [
        [
          col(contentType === "article" ? "article_id" : "magazine_id"),
          "id",
        ],
        [fn("count", "*"), "count"],
      ],
      group: [col(contentType === "article" ? "article_id" : "magazine_id")],
      raw: true,
    }),
    contentType === "article"
      ? GuestLike.findAll({
          where: { articleId: { [Op.in]: ids }, createdAt: timeRange },
          attributes: [[col("article_id"), "id"], [fn("count", "*"), "count"]],
          group: [col("article_id")],
          raw: true,
        })
      : [],
    contentType === "article"
      ? Comment.findAll({
          where: {
            articleId: { [Op.in]: ids },
            status: "approved",
            createdAt: timeRange,
          },
          attributes: [[col("article_id"), "id"], [fn("count", "*"), "count"]],
          group: [col("article_id")],
          raw: true,
        })
      : [],
  ]);

  const toMap = (rows: unknown) =>
    new Map(
      (rows as EventAggregateRow[]).map((row) => [
        String(row.id),
        Number(row.count),
      ]),
    );

  return {
    views: toMap(viewRows),
    likes: toMap(likeRows),
    comments: toMap(commentRows),
    shares: toMap(shareRows),
  };
}

export async function rankContent(
  contentType: "article" | "magazine",
  metric: RankingMetric,
  period: AnalyticsPeriod,
  limit: number,
  page: number,
) {
  const offset = (page - 1) * limit;
  const rows = await rankContentIds(
    contentType,
    metric,
    period,
    limit + 1,
    offset,
  );
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const ids = pageRows.map((row) => row.content_id);
  const scoreById = new Map(
    pageRows.map((row) => [row.content_id, Number(row.score)]),
  );
  const [content, metrics] = await Promise.all([
    contentType === "article"
      ? Article.findAll({
          where: { id: { [Op.in]: ids } },
          attributes: [
            "id",
            "title",
            "slug",
            "status",
            "publishedAt",
            "archivedAt",
          ],
          include: [
            {
              model: Category,
              as: "category",
              attributes: ["id", "name", "slug"],
              required: false,
            },
          ],
        })
      : MagazineEdition.findAll({
          where: { id: { [Op.in]: ids } },
          attributes: [
            "id",
            "title",
            "slug",
            "status",
            "publishedAt",
            "editionNumber",
          ],
        }),
    loadContentMetrics(contentType, ids, period),
  ]);

  const contentById = new Map(content.map((item) => [item.id, item]));
  const now = new Date();
  const entries: RankingEntry[] = [];

  for (const row of pageRows) {
    const item = contentById.get(row.content_id);

    if (!item) continue;

    if (contentType === "article") {
      if (!isEligibleArticle(item as Article, now)) continue;
    } else if (!isEligibleMagazine(item as MagazineEdition, now)) {
      continue;
    }

    const views = metrics.views.get(item.id) ?? 0;
    const likes = metrics.likes.get(item.id) ?? 0;
    const comments = metrics.comments.get(item.id) ?? 0;
    const shares = metrics.shares.get(item.id) ?? 0;
    const engagementActions = likes + comments + shares;

    const article =
      contentType === "article" ? (item as Article) : null;

    entries.push({
      id: item.id,
      title: item.title,
      slug: item.slug,
      issueNumber:
        contentType === "magazine"
          ? (item as MagazineEdition).editionNumber
          : null,
      publishedAt: item.publishedAt?.toISOString() ?? null,
      category: article?.category
        ? {
            id: article.category.id,
            name: article.category.name,
            slug: article.category.slug,
          }
        : null,
      views,
      likes,
      comments,
      shares,
      engagementActions,
      engagementRate:
        views > 0
          ? Math.round((engagementActions / views) * 1000) / 10
          : null,
      score: scoreById.get(item.id) ?? 0,
    });
  }

  return { entries, hasMore };
}
