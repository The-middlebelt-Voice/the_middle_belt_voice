import { Router, type RequestHandler } from "express";
import { Op, fn, col } from "sequelize";
import { ContentView, Article, MagazineEdition, ContentShare } from "../models/index.js";
import { requirePermission } from "../middleware/auth.js";

function asyncHandler(
  fn: (req: any, res: any, next: any) => Promise<any>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

const router = Router();

router.get(
  "/overview",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { days = "30" } = req.query;
    const daysNum = Math.min(Math.max(parseInt(String(days), 10) || 30, 1), 365);
    const since = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);

    const [totalViews, articleViews, magazineViews, totalShares, articleShares, magazineShares, recentViews] = await Promise.all([
      ContentView.count({ where: { viewedAt: { [Op.gte]: since } } }),
      ContentView.count({ where: { contentType: "article", viewedAt: { [Op.gte]: since } } }),
      ContentView.count({ where: { contentType: "magazine", viewedAt: { [Op.gte]: since } } }),
      ContentShare.count({ where: { sharedAt: { [Op.gte]: since } } }),
      ContentShare.count({ where: { contentType: "article", sharedAt: { [Op.gte]: since } } }),
      ContentShare.count({ where: { contentType: "magazine", sharedAt: { [Op.gte]: since } } }),
      ContentView.findAll({
        where: { viewedAt: { [Op.gte]: since } },
        attributes: [
          [fn("date_trunc", "day", col("viewed_at")), "date"],
          [fn("count", "*"), "count"],
        ],
        group: [fn("date_trunc", "day", col("viewed_at"))],
        order: [[fn("date_trunc", "day", col("viewed_at")), "ASC"]],
        raw: true,
      }),
    ]);

    res.json({
      periodDays: daysNum,
      totalViews,
      articleViews,
      magazineViews,
      totalShares,
      articleShares,
      magazineShares,
      viewsByDay: recentViews.map((row: any) => ({
        date: row.date,
        count: Number(row.count),
      })),
    });
  }),
);

router.get(
  "/top-content",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { days = "30", limit = "10" } = req.query;
    const daysNum = Math.min(Math.max(parseInt(String(days), 10) || 30, 1), 365);
    const limitNum = Math.min(Math.max(parseInt(String(limit), 10) || 10, 1), 50);
    const since = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);

    const articleResults = await ContentView.findAll({
      where: { contentType: "article", viewedAt: { [Op.gte]: since }, articleId: { [Op.ne]: null } },
      attributes: ["articleId", [fn("count", "*"), "views"]],
      group: ["articleId"],
      order: [[fn("count", "*"), "DESC"]],
      limit: limitNum,
      raw: true,
    });

    const magazineResults = await ContentView.findAll({
      where: { contentType: "magazine", viewedAt: { [Op.gte]: since }, magazineId: { [Op.ne]: null } },
      attributes: ["magazineId", [fn("count", "*"), "views"]],
      group: ["magazineId"],
      order: [[fn("count", "*"), "DESC"]],
      limit: limitNum,
      raw: true,
    });

    const articleIds = articleResults.map((r: any) => r.articleId).filter(Boolean);
    const magazineIds = magazineResults.map((r: any) => r.magazineId).filter(Boolean);

    const [articles, magazines] = await Promise.all([
      articleIds.length ? Article.findAll({ where: { id: { [Op.in]: articleIds } } }) : [],
      magazineIds.length ? MagazineEdition.findAll({ where: { id: { [Op.in]: magazineIds } } }) : [],
    ]);

    const articleMap = new Map(articles.map((a) => [a.id, a]));
    const magazineMap = new Map(magazines.map((m) => [m.id, m]));

    const topArticles = articleResults.map((r: any) => {
      const a = articleMap.get(r.articleId);
      return {
        id: r.articleId,
        title: a?.title || null,
        slug: a?.slug || null,
        views: Number(r.views),
      };
    });

    const topMagazines = magazineResults.map((r: any) => {
      const m = magazineMap.get(r.magazineId);
      return {
        id: r.magazineId,
        title: m?.title || null,
        slug: m?.slug || null,
        issueNumber: (m as any)?.issueNumber || (m as any)?.editionNumber || null,
        views: Number(r.views),
      };
    });

    res.json({ topArticles, topMagazines });
  }),
);

router.get(
  "/content/:contentType/:id",
  requirePermission("content:manage"),
  asyncHandler(async (req, res) => {
    const { contentType, id } = req.params;
    const { days = "30" } = req.query;
    const daysNum = Math.min(Math.max(parseInt(String(days), 10) || 30, 1), 365);
    const since = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);

    if (contentType !== "article" && contentType !== "magazine") {
      return res.status(400).json({ message: "Invalid content type" });
    }

    const where: any = { contentType, viewedAt: { [Op.gte]: since } };
    if (contentType === "article") where.articleId = id;
    else where.magazineId = id;

    const [totalViews, daily] = await Promise.all([
      ContentView.count({ where }),
      ContentView.findAll({
        where,
        attributes: [
          [fn("date_trunc", "day", col("viewed_at")), "date"],
          [fn("count", "*"), "count"],
        ],
        group: [fn("date_trunc", "day", col("viewed_at"))],
        order: [[fn("date_trunc", "day", col("viewed_at")), "ASC"]],
        raw: true,
      }),
    ]);

    res.json({
      contentType,
      id,
      periodDays: daysNum,
      totalViews,
      viewsByDay: daily.map((row: any) => ({
        date: row.date,
        count: Number(row.count),
      })),
    });
  }),
);

export default router;
