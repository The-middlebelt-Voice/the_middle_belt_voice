import { Op, col, fn } from "sequelize";
import {
  Comment,
  ContentShare,
  ContentView,
  GuestLike,
} from "../models/index.js";
import {
  analyticsBuckets,
  dateKey,
  type AnalyticsPeriod,
} from "./period.js";
import { loadContentMetrics } from "./rankings.js";

type CountRow = { bucket: Date | string; count: number | string };

function toCountMap(rows: CountRow[]): Map<string, number> {
  return new Map(
    rows.map((row) => [dateKey(row.bucket), Number(row.count)]),
  );
}

function rate(actions: number, views: number): number | null {
  if (views <= 0) return null;
  return Math.round((actions / views) * 1000) / 10;
}

async function getContentTimeSeries(
  contentType: "article" | "magazine",
  id: string,
  period: AnalyticsPeriod,
) {
  const timeRange = { [Op.gte]: period.start, [Op.lt]: period.end };
  const contentWhere =
    contentType === "article"
      ? { contentType: "article" as const, articleId: id }
      : { contentType: "magazine" as const, magazineId: id };
  const bucket = (column: string) =>
    fn(
      "to_char",
      fn(
        "date_trunc",
        period.granularity,
        fn("timezone", "UTC", col(column)),
      ),
      "YYYY-MM-DD",
    );

  const [viewRows, shareRows, likeRows, commentRows] = await Promise.all([
    ContentView.findAll({
      where: { ...contentWhere, viewedAt: timeRange },
      attributes: [[bucket("viewed_at"), "bucket"], [fn("count", "*"), "count"]],
      group: [bucket("viewed_at")],
      raw: true,
    }),
    ContentShare.findAll({
      where: { ...contentWhere, sharedAt: timeRange },
      attributes: [[bucket("shared_at"), "bucket"], [fn("count", "*"), "count"]],
      group: [bucket("shared_at")],
      raw: true,
    }),
    contentType === "article"
      ? GuestLike.findAll({
          where: { articleId: id, createdAt: timeRange },
          attributes: [
            [bucket("created_at"), "bucket"],
            [fn("count", "*"), "count"],
          ],
          group: [bucket("created_at")],
          raw: true,
        })
      : [],
    contentType === "article"
      ? Comment.findAll({
          where: {
            articleId: id,
            status: "approved",
            createdAt: timeRange,
          },
          attributes: [
            [bucket("created_at"), "bucket"],
            [fn("count", "*"), "count"],
          ],
          group: [bucket("created_at")],
          raw: true,
        })
      : [],
  ]);

  const views = toCountMap(viewRows as unknown as CountRow[]);
  const shares = toCountMap(shareRows as unknown as CountRow[]);
  const likes = toCountMap(likeRows as unknown as CountRow[]);
  const comments = toCountMap(commentRows as unknown as CountRow[]);

  return analyticsBuckets(period).map((date) => ({
    date,
    views: views.get(date) ?? 0,
    likes: likes.get(date) ?? 0,
    comments: comments.get(date) ?? 0,
    shares: shares.get(date) ?? 0,
  }));
}

export async function getContentAnalytics(
  contentType: "article" | "magazine",
  id: string,
  period: AnalyticsPeriod,
  options: { includeSeries?: boolean } = {},
) {
  const includeSeries = options.includeSeries ?? true;
  const [metrics, series] = await Promise.all([
    loadContentMetrics(contentType, [id], period),
    includeSeries
      ? getContentTimeSeries(contentType, id, period)
      : Promise.resolve([]),
  ]);

  const views = metrics.views.get(id) ?? 0;
  const likes = metrics.likes.get(id) ?? 0;
  const comments = metrics.comments.get(id) ?? 0;
  const shares = metrics.shares.get(id) ?? 0;
  const engagementActions = likes + comments + shares;

  return {
    views,
    likes,
    comments,
    shares,
    engagementActions,
    engagementRate: rate(engagementActions, views),
    series,
  };
}
