import { Op, QueryTypes } from "sequelize";
import type { Permission } from "../auth/permissions.js";
import { getSequelize } from "../database/sequelize.js";
import { Article } from "../models/article.js";
import { Comment } from "../models/comment.js";
import { MagazineEdition } from "../models/magazine-edition.js";

export interface DashboardDraftSummary {
  total: number;
  articles: number;
  articlesInReview: number;
  magazines: number;
  href: string;
}

export interface DashboardScheduledItem {
  id: string;
  title: string;
  scheduledFor: string;
  href: string;
}

export interface DashboardScheduledSummary {
  total: number;
  overdue: number;
  nextScheduledAt: string | null;
  items: DashboardScheduledItem[];
  href: string;
}

export interface DashboardCommentSummary {
  pending: number;
  href: string;
}

export interface DashboardMediaIssue {
  id: string;
  contentType: "article" | "magazine";
  title: string;
  issue: string;
  href: string;
}

export interface DashboardMediaSummary {
  total: number;
  items: DashboardMediaIssue[];
  href: string;
}

export interface DashboardBackgroundJobSummary {
  supported: false;
  reason: string;
}

export interface DashboardOperations {
  generatedAt: string;
  drafts: DashboardDraftSummary | null;
  scheduled: DashboardScheduledSummary | null;
  comments: DashboardCommentSummary | null;
  media: DashboardMediaSummary | null;
  backgroundJobs: DashboardBackgroundJobSummary | null;
}

interface MediaIssueRow {
  id: string;
  content_type: "article" | "magazine";
  title: string;
  issue: string;
  total_count: number | string;
}

const ARTICLE_MEDIA_ISSUES_QUERY = `
  SELECT
    article.id,
    'article'::text AS content_type,
    article.title,
    CASE
      WHEN media.id IS NULL THEN 'Featured media is no longer available'
      WHEN media.kind <> 'image' THEN 'Featured media is not an image'
      ELSE 'Featured media is not public'
    END AS issue,
    article.updated_at
  FROM articles AS article
  LEFT JOIN media_assets AS media ON media.id = article.featured_media_id
  WHERE article.deleted_at IS NULL
    AND article.status IN ('published', 'scheduled')
    AND article.featured_media_id IS NOT NULL
    AND (
      media.id IS NULL
      OR media.kind <> 'image'
      OR media.visibility <> 'public'
    )
`;

const MAGAZINE_MEDIA_ISSUES_QUERY = `
  SELECT
    magazine.id,
    'magazine'::text AS content_type,
    magazine.title,
    CASE
      WHEN magazine.file_media_id IS NULL THEN 'Magazine file is missing'
      WHEN magazine_file.id IS NULL THEN 'Magazine file is no longer available'
      WHEN magazine_cover.id IS NULL THEN 'Magazine cover is no longer available'
      WHEN magazine_cover.kind <> 'image' THEN 'Magazine cover is not an image'
      ELSE 'Magazine cover is not public'
    END AS issue,
    magazine.updated_at
  FROM magazine_editions AS magazine
  LEFT JOIN media_assets AS magazine_file
    ON magazine_file.id = magazine.file_media_id
  LEFT JOIN media_assets AS magazine_cover
    ON magazine_cover.id = magazine.cover_media_id
  WHERE magazine.deleted_at IS NULL
    AND magazine.status = 'published'
    AND (
      magazine.file_media_id IS NULL
      OR magazine_file.id IS NULL
      OR (
        magazine.cover_media_id IS NOT NULL
        AND (
          magazine_cover.id IS NULL
          OR magazine_cover.kind <> 'image'
          OR magazine_cover.visibility <> 'public'
        )
      )
    )
`;

async function getMediaIssues(
  includeArticles: boolean,
  includeMagazines: boolean,
): Promise<MediaIssueRow[]> {
  const sources = [
    includeArticles ? ARTICLE_MEDIA_ISSUES_QUERY : null,
    includeMagazines ? MAGAZINE_MEDIA_ISSUES_QUERY : null,
  ].filter((source): source is string => source !== null);

  if (sources.length === 0) return [];

  return getSequelize().query<MediaIssueRow>(
    `
      WITH media_issues AS (
        ${sources.join("\nUNION ALL\n")}
      )
      SELECT
        id,
        content_type,
        title,
        issue,
        COUNT(*) OVER() AS total_count
      FROM media_issues
      ORDER BY updated_at DESC, id DESC
      LIMIT 5
    `,
    { type: QueryTypes.SELECT },
  );
}

function mediaIssueHref(issue: MediaIssueRow): string {
  return issue.content_type === "article"
    ? `/admin/content/articles/${issue.id}/edit`
    : "/admin/content/magazines";
}

export async function getDashboardOperations(
  permissions: readonly Permission[],
): Promise<DashboardOperations> {
  const canManageArticles = permissions.includes("content:manage");
  const canManageMagazines = permissions.includes("magazines:manage");
  const canModerateComments = permissions.includes("comments:moderate");
  const canManageMedia = permissions.includes("media:manage");
  const canViewContent = canManageArticles || canManageMagazines;

  const now = new Date();

  const [
    draftArticles,
    reviewArticles,
    draftMagazines,
    scheduledCount,
    overdueCount,
    nextScheduled,
    pendingComments,
    mediaRows,
  ] = await Promise.all([
    canManageArticles
      ? Article.count({ where: { status: "draft" } })
      : Promise.resolve(0),
    canManageArticles
      ? Article.count({ where: { status: "review" } })
      : Promise.resolve(0),
    canManageMagazines
      ? MagazineEdition.count({ where: { status: "draft" } })
      : Promise.resolve(0),
    canManageArticles
      ? Article.count({
          where: {
            status: "scheduled",
            scheduledFor: { [Op.gt]: now },
          },
        })
      : Promise.resolve(0),
    canManageArticles
      ? Article.count({
          where: {
            status: "scheduled",
            scheduledFor: { [Op.lte]: now },
          },
        })
      : Promise.resolve(0),
    canManageArticles
      ? Article.findAll({
          where: {
            status: "scheduled",
            scheduledFor: { [Op.gt]: now },
          },
          attributes: ["id", "title", "scheduledFor"],
          order: [
            ["scheduledFor", "ASC"],
            ["id", "ASC"],
          ],
          limit: 5,
        })
      : Promise.resolve([]),
    canModerateComments
      ? Comment.count({ where: { status: "pending" } })
      : Promise.resolve(0),
    canViewContent
      ? getMediaIssues(canManageArticles, canManageMagazines)
      : Promise.resolve([]),
  ]);

  const mediaTotal =
    mediaRows.length > 0 ? Number(mediaRows[0]?.total_count ?? 0) : 0;
  const mediaIssues = mediaRows.map((row) => ({
    id: row.id,
    contentType: row.content_type,
    title: row.title,
    issue: row.issue,
    href: mediaIssueHref(row),
  }));

  const draftTotal =
    draftArticles + reviewArticles + draftMagazines;

  return {
    generatedAt: new Date().toISOString(),
    drafts:
      canViewContent
        ? {
            total: draftTotal,
            articles: draftArticles,
            articlesInReview: reviewArticles,
            magazines: draftMagazines,
            href: canManageArticles
              ? "/admin/content/articles"
              : "/admin/content/magazines",
          }
        : null,
    scheduled: canManageArticles
      ? {
          total: scheduledCount,
          overdue: overdueCount,
          nextScheduledAt:
            nextScheduled[0]?.scheduledFor?.toISOString() ?? null,
          items: nextScheduled.map((article) => ({
            id: article.id,
            title: article.title,
            scheduledFor: article.scheduledFor!.toISOString(),
            href: `/admin/content/articles/${article.id}/edit`,
          })),
          href: "/admin/content/articles",
        }
      : null,
    comments: canModerateComments
      ? {
          pending: pendingComments,
          href: "/admin/comments",
        }
      : null,
    media: canViewContent
      ? {
          total: mediaTotal,
          items: mediaIssues,
          href: canManageMedia ? "/admin/media" : "/admin/content/articles",
        }
      : null,
    backgroundJobs: canViewContent
      ? {
          supported: false,
          reason:
            "Scheduled publication runs in-process and does not persist job attempts, so failed background jobs cannot be reported reliably.",
        }
      : null,
  };
}
