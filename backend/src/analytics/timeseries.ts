import { Op, fn, col } from "sequelize";
import {
  Article,
  Comment,
  ContentShare,
  ContentView,
  EmailSubscription,
  GuestLike,
  MagazineEdition,
} from "../models/index.js";
import {
  analyticsBuckets,
  dateKey,
  type AnalyticsPeriod,
} from "./period.js";
import { countActiveSubscribersAt } from "./subscriptions.js";
import { getTrackingStartDate } from "./tracking-start.js";

type CountRow = { bucket: Date | string; count: number | string };

function toCountMap(rows: CountRow[]): Map<string, number> {
  return new Map(
    rows.map((row) => [dateKey(row.bucket), Number(row.count)]),
  );
}

export async function getAnalyticsTimeSeries(
  period: AnalyticsPeriod,
  now = new Date(),
) {
  const { start, end } = period;
  const timeRange = { [Op.gte]: start, [Op.lt]: end };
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

  const [
    viewRows,
    likeRows,
    commentRows,
    shareRows,
    articleRows,
    magazineRows,
    newSubscriberRows,
    verifiedSubscriberRows,
    unsubscribedRows,
    activeSubscribersAtStart,
    trackingStartDate,
  ] = await Promise.all([
    ContentView.findAll({
      where: { viewedAt: timeRange },
      attributes: [[bucket("viewed_at"), "bucket"], [fn("count", "*"), "count"]],
      group: [bucket("viewed_at")],
      raw: true,
    }),
    GuestLike.findAll({
      where: { createdAt: timeRange },
      attributes: [
        [bucket("created_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("created_at")],
      raw: true,
    }),
    Comment.findAll({
      where: { status: "approved", createdAt: timeRange },
      attributes: [
        [bucket("created_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("created_at")],
      raw: true,
    }),
    ContentShare.findAll({
      where: { sharedAt: timeRange },
      attributes: [[bucket("shared_at"), "bucket"], [fn("count", "*"), "count"]],
      group: [bucket("shared_at")],
      raw: true,
    }),
    Article.findAll({
      where: {
        status: "published",
        archivedAt: null,
        publishedAt: {
          [Op.gte]: start,
          [Op.lt]: end,
          [Op.lte]: now,
        },
      },
      attributes: [
        [bucket("published_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("published_at")],
      raw: true,
    }),
    MagazineEdition.findAll({
      where: {
        status: "published",
        publishedAt: {
          [Op.gte]: start,
          [Op.lt]: end,
          [Op.lte]: now,
        },
      },
      attributes: [
        [bucket("published_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("published_at")],
      raw: true,
    }),
    EmailSubscription.findAll({
      where: { createdAt: timeRange },
      attributes: [
        [bucket("created_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("created_at")],
      raw: true,
    }),
    EmailSubscription.findAll({
      where: { verifiedAt: timeRange },
      attributes: [
        [bucket("verified_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("verified_at")],
      raw: true,
    }),
    EmailSubscription.findAll({
      where: { unsubscribedAt: timeRange },
      attributes: [
        [bucket("unsubscribed_at"), "bucket"],
        [fn("count", "*"), "count"],
      ],
      group: [bucket("unsubscribed_at")],
      raw: true,
    }),
    countActiveSubscribersAt(start),
    getTrackingStartDate(),
  ]);

  const views = toCountMap(viewRows as unknown as CountRow[]);
  const likes = toCountMap(likeRows as unknown as CountRow[]);
  const comments = toCountMap(commentRows as unknown as CountRow[]);
  const shares = toCountMap(shareRows as unknown as CountRow[]);
  const articles = toCountMap(articleRows as unknown as CountRow[]);
  const magazines = toCountMap(magazineRows as unknown as CountRow[]);
  const newSubscriptions = toCountMap(
    newSubscriberRows as unknown as CountRow[],
  );
  const verifiedSubscriptions = toCountMap(
    verifiedSubscriberRows as unknown as CountRow[],
  );
  const unsubscribed = toCountMap(unsubscribedRows as unknown as CountRow[]);
  const buckets = analyticsBuckets(period);
  let activeSubscribers = activeSubscribersAtStart;

  return {
    period: {
      start: start.toISOString(),
      end: end.toISOString(),
      days: period.days,
      granularity: period.granularity,
    },
    trackingStartDate: trackingStartDate
      ? trackingStartDate.toISOString()
      : null,
    views: buckets.map((date) => ({
      date,
      count: views.get(date) ?? 0,
    })),
    engagement: buckets.map((date) => {
      const likeCount = likes.get(date) ?? 0;
      const commentCount = comments.get(date) ?? 0;
      const shareCount = shares.get(date) ?? 0;

      return {
        date,
        likes: likeCount,
        comments: commentCount,
        shares: shareCount,
        total: likeCount + commentCount + shareCount,
      };
    }),
    publications: buckets.map((date) => {
      const articleCount = articles.get(date) ?? 0;
      const magazineCount = magazines.get(date) ?? 0;

      return {
        date,
        articles: articleCount,
        magazines: magazineCount,
        total: articleCount + magazineCount,
      };
    }),
    subscriptions: buckets.map((date) => {
      const created = newSubscriptions.get(date) ?? 0;
      const verified = verifiedSubscriptions.get(date) ?? 0;
      const removed = unsubscribed.get(date) ?? 0;
      activeSubscribers += verified - removed;

      return {
        date,
        newSubscriptions: created,
        verifiedSubscriptions: verified,
        unsubscribed: removed,
        net: created - removed,
        active: activeSubscribers,
      };
    }),
  };
}
