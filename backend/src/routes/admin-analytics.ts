import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import { Op, fn, col } from "sequelize";
import { z } from "zod";
import { parseInput } from "../auth/validation.js";
import { ApiError } from "../errors/api-error.js";
import {
  ContentView,
  Article,
  MagazineEdition,
  ContentShare,
} from "../models/index.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import {
  CATEGORY_SORTS,
  RANKING_CONTENT_TYPES,
  RANKING_METRICS,
  getAnalyticsSummary,
  getAnalyticsTimeSeries,
  getCategoryAnalytics,
  getRecentContent,
  periodFields,
  rankContent,
  resolveAnalyticsPeriod,
  validatePeriodQuery,
} from "../analytics/index.js";

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

const periodQuerySchema = z
  .object(periodFields)
  .superRefine(validatePeriodQuery);

const topContentQuerySchema = z
  .object({
    ...periodFields,
    limit: z.coerce.number().int().min(1).max(50).default(10),
    page: z.coerce.number().int().min(1).max(100).default(1),
    metric: z.enum(RANKING_METRICS).default("views"),
    contentType: z.enum(RANKING_CONTENT_TYPES).default("all"),
  })
  .superRefine(validatePeriodQuery);

const categoryQuerySchema = z
  .object({
    ...periodFields,
    limit: z.coerce.number().int().min(1).max(50).default(20),
    page: z.coerce.number().int().min(1).max(100).default(1),
    sort: z.enum(CATEGORY_SORTS).default("views"),
  })
  .superRefine(validatePeriodQuery);

const recentContentQuerySchema = z
  .object({
    ...periodFields,
    limit: z.coerce.number().int().min(1).max(20).default(6),
  })
  .superRefine(validatePeriodQuery);

const contentParamsSchema = z.object({
  contentType: z.enum(["article", "magazine"]),
  id: z.string().uuid(),
});

function percentageChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

const router = Router();

router.use(requireAuth);
router.use((_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});

router.get(
  "/overview",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const input = parseInput(periodQuerySchema, req.query);
    const period = resolveAnalyticsPeriod(input);
    const summary = await getAnalyticsSummary(period);

    res.json(summary);
  }),
);

router.get(
  "/timeseries",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const input = parseInput(periodQuerySchema, req.query);
    const period = resolveAnalyticsPeriod(input);
    const series = await getAnalyticsTimeSeries(period);

    res.json(series);
  }),
);

router.get(
  "/top-content",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { limit, page, metric, contentType, ...periodInput } = parseInput(
      topContentQuerySchema,
      req.query,
    );
    const period = resolveAnalyticsPeriod(periodInput);

    const [articleRanking, magazineRanking] = await Promise.all([
      contentType === "magazine"
        ? Promise.resolve({ entries: [], hasMore: false })
        : rankContent("article", metric, period, limit, page),
      contentType === "article"
        ? Promise.resolve({ entries: [], hasMore: false })
        : rankContent("magazine", metric, period, limit, page),
    ]);

    res.json({
      topArticles: articleRanking.entries,
      topMagazines: magazineRanking.entries,
      meta: {
        period,
        page,
        limit,
        metric,
        contentType,
        hasMore: articleRanking.hasMore || magazineRanking.hasMore,
      },
    });
  }),
);

router.get(
  "/categories",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { limit, page, sort, ...periodInput } = parseInput(
      categoryQuerySchema,
      req.query,
    );
    const period = resolveAnalyticsPeriod(periodInput);
    const categories = await getCategoryAnalytics(
      period,
      sort,
      page,
      limit,
    );

    res.json(categories);
  }),
);

router.get(
  "/recent-content",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { limit, ...periodInput } = parseInput(
      recentContentQuerySchema,
      req.query,
    );
    const period = resolveAnalyticsPeriod(periodInput);
    const recent = await getRecentContent(period, limit);

    res.json(recent);
  }),
);

router.get(
  "/content/:contentType/:id",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { contentType, id } = parseInput(contentParamsSchema, req.params);
    const input = parseInput(periodQuerySchema, req.query);
    const period = resolveAnalyticsPeriod(input);
    const { start: since, end } = period;
    const previousSince = new Date(
      since.getTime() - (end.getTime() - since.getTime()),
    );

    const content =
      contentType === "article"
        ? await Article.findByPk(id, {
            attributes: ["id", "title", "slug", "status", "publishedAt"],
          })
        : await MagazineEdition.findByPk(id, {
            attributes: [
              "id",
              "title",
              "slug",
              "status",
              "publishedAt",
              "editionNumber",
            ],
          });

    if (!content) {
      throw new ApiError(404, "CONTENT_NOT_FOUND", "Content not found.");
    }

    const contentTypeWhere =
      contentType === "article"
        ? { contentType: "article" as const, articleId: id }
        : { contentType: "magazine" as const, magazineId: id };

    const [
      totalViews,
      previousViews,
      totalShares,
      dailyViews,
      dailyShares,
      sharesByPlatform,
    ] = await Promise.all([
      ContentView.count({
        where: {
          ...contentTypeWhere,
          viewedAt: { [Op.gte]: since, [Op.lt]: end },
        },
      }),
      ContentView.count({
        where: {
          ...contentTypeWhere,
          viewedAt: { [Op.gte]: previousSince, [Op.lt]: since },
        },
      }),
      ContentShare.count({
        where: {
          ...contentTypeWhere,
          sharedAt: { [Op.gte]: since, [Op.lt]: end },
        },
      }),
      ContentView.findAll({
        where: {
          ...contentTypeWhere,
          viewedAt: { [Op.gte]: since, [Op.lt]: end },
        },
        attributes: [
          [fn("date_trunc", "day", col("viewed_at")), "date"],
          [fn("count", "*"), "count"],
        ],
        group: [fn("date_trunc", "day", col("viewed_at"))],
        order: [[fn("date_trunc", "day", col("viewed_at")), "ASC"]],
        raw: true,
      }),
      ContentShare.findAll({
        where: {
          ...contentTypeWhere,
          sharedAt: { [Op.gte]: since, [Op.lt]: end },
        },
        attributes: [
          [fn("date_trunc", "day", col("shared_at")), "date"],
          [fn("count", "*"), "count"],
        ],
        group: [fn("date_trunc", "day", col("shared_at"))],
        order: [[fn("date_trunc", "day", col("shared_at")), "ASC"]],
        raw: true,
      }),
      ContentShare.findAll({
        where: {
          ...contentTypeWhere,
          sharedAt: { [Op.gte]: since, [Op.lt]: end },
        },
        attributes: [
          [fn("coalesce", col("platform"), "other"), "platform"],
          [fn("count", "*"), "count"],
        ],
        group: [fn("coalesce", col("platform"), "other")],
        order: [[fn("count", "*"), "DESC"]],
        raw: true,
      }),
    ]);

    const viewsByDate = new Map<string, number>(
      (dailyViews as unknown as Array<{ date: string; count: number }>).map(
        (row) => [String(row.date).slice(0, 10), Number(row.count)],
      ),
    );
    const sharesByDate = new Map<string, number>(
      (dailyShares as unknown as Array<{ date: string; count: number }>).map(
        (row) => [String(row.date).slice(0, 10), Number(row.count)],
      ),
    );
    const dates = Array.from(
      new Set([...viewsByDate.keys(), ...sharesByDate.keys()]),
    ).sort();

    res.json({
      contentType,
      id,
      title: content.title,
      slug: content.slug,
      status: content.status,
      publishedAt: content.publishedAt,
      editionNumber:
        contentType === "magazine"
          ? (content as MagazineEdition).editionNumber
          : null,
      periodDays: period.days,
      period: {
        start: since.toISOString(),
        end: end.toISOString(),
        days: period.days,
        granularity: period.granularity,
      },
      totalViews,
      totalShares,
      previousViews,
      viewChange: totalViews - previousViews,
      viewChangePercent: percentageChange(totalViews, previousViews),
      viewsByDay: dates.map((date) => ({
        date,
        views: viewsByDate.get(date) ?? 0,
        shares: sharesByDate.get(date) ?? 0,
      })),
      sharesByPlatform: (
        sharesByPlatform as unknown as Array<{
          platform: string | null;
          count: number;
        }>
      ).map((row) => ({
        platform: row.platform ?? "other",
        count: Number(row.count),
      })),
    });
  }),
);

export default router;
