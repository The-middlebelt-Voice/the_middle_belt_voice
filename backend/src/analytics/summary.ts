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
import type { AnalyticsPeriod } from "./period.js";
import { countActiveSubscribersAt } from "./subscriptions.js";
import { getTrackingStartDate } from "./tracking-start.js";

function range(start: Date, end: Date) {
  return { [Op.gte]: start, [Op.lt]: end };
}

function percentageChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function rate(actions: number, views: number): number | null {
  if (views <= 0) return null;
  return Math.round((actions / views) * 1000) / 10;
}

export async function getAnalyticsSummary(
  period: AnalyticsPeriod,
  now = new Date(),
) {
  const { start, end } = period;
  const durationMs = end.getTime() - start.getTime();
  const previousStart = new Date(start.getTime() - durationMs);
  const previousEnd = start;

  const [
    totalArticles,
    publishedArticles,
    draftArticles,
    reviewArticles,
    scheduledArticles,
    archivedArticles,
    totalMagazines,
    publishedMagazines,
    draftMagazines,
    archivedMagazines,
    totalViews,
    articleViews,
    magazineViews,
    totalShares,
    articleShares,
    magazineShares,
    approximateUniqueVisitors,
    previousViews,
    previousShares,
    previousUniqueVisitors,
    likes,
    previousLikes,
    approvedComments,
    submittedComments,
    previousApprovedComments,
    totalComments,
    pendingComments,
    activeSubscribers,
    activeSubscribersAtStart,
    pendingSubscribers,
    unsubscribedSubscribers,
    totalSubscribers,
    newSubscribers,
    unsubscribedInPeriod,
    previousNewSubscribers,
    recentViews,
    allTimeViews,
    allTimeShares,
    trackingStartDate,
  ] = await Promise.all([
    Article.count(),
    Article.count({
      where: {
        status: "published",
        archivedAt: null,
        publishedAt: { [Op.ne]: null, [Op.lte]: now },
      },
    }),
    Article.count({ where: { status: "draft" } }),
    Article.count({ where: { status: "review" } }),
    Article.count({ where: { status: "scheduled" } }),
    Article.count({ where: { status: "archived" } }),
    MagazineEdition.count(),
    MagazineEdition.count({
      where: {
        status: "published",
        publishedAt: { [Op.ne]: null, [Op.lte]: now },
      },
    }),
    MagazineEdition.count({ where: { status: "draft" } }),
    MagazineEdition.count({ where: { status: "archived" } }),
    ContentView.count({ where: { viewedAt: range(start, end) } }),
    ContentView.count({
      where: { contentType: "article", viewedAt: range(start, end) },
    }),
    ContentView.count({
      where: { contentType: "magazine", viewedAt: range(start, end) },
    }),
    ContentShare.count({ where: { sharedAt: range(start, end) } }),
    ContentShare.count({
      where: { contentType: "article", sharedAt: range(start, end) },
    }),
    ContentShare.count({
      where: { contentType: "magazine", sharedAt: range(start, end) },
    }),
    ContentView.count({
      distinct: true,
      col: "visitorKey",
      where: {
        viewedAt: range(start, end),
        visitorKey: { [Op.ne]: null },
      },
    }),
    ContentView.count({
      where: { viewedAt: range(previousStart, previousEnd) },
    }),
    ContentShare.count({
      where: { sharedAt: range(previousStart, previousEnd) },
    }),
    ContentView.count({
      distinct: true,
      col: "visitorKey",
      where: {
        viewedAt: range(previousStart, previousEnd),
        visitorKey: { [Op.ne]: null },
      },
    }),
    GuestLike.count({ where: { createdAt: range(start, end) } }),
    GuestLike.count({
      where: { createdAt: range(previousStart, previousEnd) },
    }),
    Comment.count({
      where: { status: "approved", createdAt: range(start, end) },
    }),
    Comment.count({ where: { createdAt: range(start, end) } }),
    Comment.count({
      where: {
        status: "approved",
        createdAt: range(previousStart, previousEnd),
      },
    }),
    Comment.count(),
    Comment.count({ where: { status: "pending" } }),
    EmailSubscription.count({ where: { status: "active" } }),
    countActiveSubscribersAt(start),
    EmailSubscription.count({ where: { status: "pending" } }),
    EmailSubscription.count({ where: { status: "unsubscribed" } }),
    EmailSubscription.count(),
    EmailSubscription.count({ where: { createdAt: range(start, end) } }),
    EmailSubscription.count({
      where: { unsubscribedAt: range(start, end) },
    }),
    EmailSubscription.count({
      where: { createdAt: range(previousStart, previousEnd) },
    }),
    ContentView.findAll({
      where: { viewedAt: range(start, end) },
      attributes: [
        [
          fn(
            "to_char",
            fn("date_trunc", "day", fn("timezone", "UTC", col("viewed_at"))),
            "YYYY-MM-DD",
          ),
          "date",
        ],
        [fn("count", "*"), "count"],
      ],
      group: [
        fn(
          "to_char",
          fn("date_trunc", "day", fn("timezone", "UTC", col("viewed_at"))),
          "YYYY-MM-DD",
        ),
      ],
      order: [
        [
          fn(
            "to_char",
            fn("date_trunc", "day", fn("timezone", "UTC", col("viewed_at"))),
            "YYYY-MM-DD",
          ),
          "ASC",
        ],
      ],
      raw: true,
    }),
    ContentView.count(),
    ContentShare.count(),
    getTrackingStartDate(),
  ]);

  const engagementActions = likes + approvedComments + totalShares;
  const previousEngagementActions =
    previousLikes + previousApprovedComments + previousShares;
  const engagementRate = rate(engagementActions, totalViews);
  const previousEngagementRate = rate(
    previousEngagementActions,
    previousViews,
  );

  return {
    periodDays: period.days,
    period: {
      start: start.toISOString(),
      end: end.toISOString(),
      days: period.days,
      granularity: period.granularity,
    },
    trackingStartDate: trackingStartDate
      ? trackingStartDate.toISOString()
      : null,
    totalViews,
    allTimeViews,
    allTimeShares,
    articleViews,
    magazineViews,
    totalShares,
    articleShares,
    magazineShares,
    approximateUniqueVisitors,
    content: {
      totalArticles,
      publishedArticles,
      draftArticles,
      reviewArticles,
      scheduledArticles,
      archivedArticles,
      totalMagazines,
      publishedMagazines,
      draftMagazines,
      archivedMagazines,
      totalContent: totalArticles + totalMagazines,
      publishedContent: publishedArticles + publishedMagazines,
    },
    engagement: {
      likes,
      approvedComments,
      shares: totalShares,
      engagementActions,
      engagementRate,
      previous: {
        likes: previousLikes,
        approvedComments: previousApprovedComments,
        shares: previousShares,
        engagementActions: previousEngagementActions,
        engagementRate: previousEngagementRate,
      },
    },
    comments: {
      total: totalComments,
      pending: pendingComments,
      submittedInPeriod: submittedComments,
      approvedInPeriod: approvedComments,
    },
    subscriptions: {
      total: totalSubscribers,
      active: activeSubscribers,
      pending: pendingSubscribers,
      unsubscribed: unsubscribedSubscribers,
      newInPeriod: newSubscribers,
      unsubscribedInPeriod,
      netInPeriod: newSubscribers - unsubscribedInPeriod,
      activeAtStart: activeSubscribersAtStart,
      activeChange: activeSubscribers - activeSubscribersAtStart,
      activeGrowthRate: percentageChange(
        activeSubscribers,
        activeSubscribersAtStart,
      ),
    },
    comparison: {
      previousTotalViews: previousViews,
      previousTotalShares: previousShares,
      previousApproximateUniqueVisitors: previousUniqueVisitors,
      previousLikes,
      previousApprovedComments,
      previousEngagementActions,
      previousEngagementRate,
      previousNewSubscribers,
      viewChange: totalViews - previousViews,
      viewChangePercent: percentageChange(totalViews, previousViews),
      shareChange: totalShares - previousShares,
      shareChangePercent: percentageChange(totalShares, previousShares),
      likeChange: likes - previousLikes,
      likeChangePercent: percentageChange(likes, previousLikes),
      commentChange: approvedComments - previousApprovedComments,
      commentChangePercent: percentageChange(
        approvedComments,
        previousApprovedComments,
      ),
      engagementChange: engagementActions - previousEngagementActions,
      engagementChangePercent: percentageChange(
        engagementActions,
        previousEngagementActions,
      ),
      subscriberChange: newSubscribers - previousNewSubscribers,
      subscriberChangePercent: percentageChange(
        newSubscribers,
        previousNewSubscribers,
      ),
    },
    viewsByDay: (
      recentViews as unknown as Array<{ date: Date | string; count: number }>
    ).map((row) => ({
      date:
        row.date instanceof Date
          ? row.date.toISOString().slice(0, 10)
          : String(row.date).slice(0, 10),
      count: Number(row.count),
    })),
  };
}

