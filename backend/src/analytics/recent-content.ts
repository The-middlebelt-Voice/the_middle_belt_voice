import { Op } from "sequelize";
import {
  Article,
  Category,
  MagazineEdition,
} from "../models/index.js";
import {
  isEligibleArticle,
  isEligibleMagazine,
} from "./content-eligibility.js";
import type { AnalyticsPeriod } from "./period.js";
import { loadContentMetrics } from "./rankings.js";

export interface RecentContentItem {
  contentType: "article" | "magazine";
  id: string;
  title: string;
  slug: string;
  issueNumber: string | null;
  category: { id: string; name: string; slug: string } | null;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementActions: number;
  engagementRate: number | null;
}

export async function getRecentContent(
  period: AnalyticsPeriod,
  limit: number,
) {
  const publishedWindow = { [Op.gte]: period.start, [Op.lt]: period.end };
  const now = new Date();

  const [articles, magazines] = await Promise.all([
    Article.findAll({
      where: {
        status: "published",
        archivedAt: null,
        publishedAt: publishedWindow,
      },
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
      order: [
        ["publishedAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    }),
    MagazineEdition.findAll({
      where: {
        status: "published",
        publishedAt: publishedWindow,
      },
      attributes: [
        "id",
        "title",
        "slug",
        "status",
        "publishedAt",
        "editionNumber",
      ],
      order: [
        ["publishedAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    }),
  ]);

  const combined = [
    ...articles
      .filter((article) => isEligibleArticle(article, now))
      .map((article) => ({
        contentType: "article" as const,
        id: article.id,
        title: article.title,
        slug: article.slug,
        issueNumber: null,
        category: article.category
          ? {
              id: article.category.id,
              name: article.category.name,
              slug: article.category.slug,
            }
          : null,
        publishedAt: article.publishedAt as Date,
      })),
    ...magazines
      .filter((magazine) => isEligibleMagazine(magazine, now))
      .map((magazine) => ({
        contentType: "magazine" as const,
        id: magazine.id,
        title: magazine.title,
        slug: magazine.slug,
        issueNumber: magazine.editionNumber,
        category: null,
        publishedAt: magazine.publishedAt as Date,
      })),
  ]
    .sort(
      (left, right) =>
        right.publishedAt.getTime() - left.publishedAt.getTime() ||
        right.id.localeCompare(left.id),
    )
    .slice(0, limit);

  const articleIds = combined
    .filter((item) => item.contentType === "article")
    .map((item) => item.id);
  const magazineIds = combined
    .filter((item) => item.contentType === "magazine")
    .map((item) => item.id);

  const [articleMetrics, magazineMetrics] = await Promise.all([
    loadContentMetrics("article", articleIds, period),
    loadContentMetrics("magazine", magazineIds, period),
  ]);

  const items: RecentContentItem[] = combined.map((item) => {
    const metrics =
      item.contentType === "article" ? articleMetrics : magazineMetrics;
    const views = metrics.views.get(item.id) ?? 0;
    const likes = metrics.likes.get(item.id) ?? 0;
    const comments = metrics.comments.get(item.id) ?? 0;
    const shares = metrics.shares.get(item.id) ?? 0;
    const engagementActions = likes + comments + shares;

    return {
      contentType: item.contentType,
      id: item.id,
      title: item.title,
      slug: item.slug,
      issueNumber: item.issueNumber,
      category: item.category,
      publishedAt: item.publishedAt.toISOString(),
      views,
      likes,
      comments,
      shares,
      engagementActions,
      engagementRate:
        views > 0
          ? Math.round((engagementActions / views) * 1000) / 10
          : null,
    };
  });

  return {
    period: {
      start: period.start.toISOString(),
      end: period.end.toISOString(),
      days: period.days,
      granularity: period.granularity,
    },
    items,
  };
}
