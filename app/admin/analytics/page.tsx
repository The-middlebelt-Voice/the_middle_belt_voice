"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AdminApiError,
  adminApi,
  type AdminAnalyticsCategories,
  type AdminAnalyticsOverview,
  type AdminAnalyticsRecentContent,
  type AdminAnalyticsTimeSeries,
  type AdminAnalyticsTopContent,
  type AdminSessionData,
  type AdminSubscriptionActivity,
} from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { createMessagingSocket } from "@/lib/messaging-socket";
import {
  CategoryPerformance,
  type CategoryPerformanceMetric,
} from "@/app/admin/analytics/_components/category-performance";
import { EditorialInsights } from "@/app/admin/analytics/_components/editorial-insights";
import { SubscriptionAnalytics } from "@/app/admin/analytics/_components/subscription-analytics";
import { TrendCharts } from "@/app/admin/analytics/_components/trend-charts";
import {
  TopContentRanking,
  type TopContentMetric,
} from "@/app/admin/analytics/_components/top-content-ranking";

const DAY_OPTIONS = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
  { value: 365, label: "Last 365 days" },
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

function ChangeIndicator({
  change,
  percent,
}: {
  change: number;
  percent: number | null;
}) {
  if (change === 0) {
    return <span className="text-xs text-slate-muted">No change</span>;
  }

  const direction = change > 0 ? "up" : "down";
  const tone = change > 0 ? "text-success" : "text-error";

  return (
    <span className={`text-xs font-semibold ${tone}`}>
      {change > 0 ? "+" : ""}
      {formatNumber(change)} {direction}
      {percent !== null ? ` (${percent > 0 ? "+" : ""}${percent}%)` : ""}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
        {label}
      </p>
      <p className="mt-2 text-3xl font-semibold text-midnight">{value}</p>
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading analytics…</span>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-line bg-white p-5 shadow-card"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-8 w-20" />
            <Skeleton className="mt-3 h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-white p-5 shadow-card">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-6 h-48 w-full" />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [overview, setOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [top, setTop] = useState<AdminAnalyticsTopContent | null>(null);
  const [series, setSeries] = useState<AdminAnalyticsTimeSeries | null>(null);
  const [ranking, setRanking] = useState<AdminAnalyticsTopContent | null>(null);
  const [rankingMetric, setRankingMetric] =
    useState<TopContentMetric>("engagement");
  const [isRankingLoading, setIsRankingLoading] = useState(false);
  const [rankingError, setRankingError] = useState("");
  const [mostCommented, setMostCommented] =
    useState<AdminAnalyticsTopContent | null>(null);
  const [recent, setRecent] = useState<AdminAnalyticsRecentContent | null>(null);
  const [subscriptionActivity, setSubscriptionActivity] = useState<
    AdminSubscriptionActivity[] | null
  >(null);
  const [categories, setCategories] = useState<AdminAnalyticsCategories | null>(
    null,
  );
  const [categoryMetric, setCategoryMetric] =
    useState<CategoryPerformanceMetric>("engagement");
  const [isCategoryLoading, setIsCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState("");
  const [days, setDays] = useState(30);
  const [isSubscriptionActivityLoading, setIsSubscriptionActivityLoading] =
    useState(false);
  const [subscriptionActivityError, setSubscriptionActivityError] = useState("");
  const [error, setError] = useState("");
  const [socket] = useState(() => createMessagingSocket());
  const [isSigningOut, setIsSigningOut] = useState(false);
  const requestIdRef = useRef(0);
  const categoryRequestIdRef = useRef(0);
  const rankingRequestIdRef = useRef(0);
  const subscriptionActivityRequestIdRef = useRef(0);
  const canReadSubscriptions =
    session?.permissions.includes("subscriptions:read") ?? false;

  useEffect(() => {
    let active = true;

    adminApi
      .me()
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof AdminApiError && err.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Session error");
      })
      .finally(() => {
        if (active) setIsSessionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!session) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsDataLoading(true);
    setError("");

    try {
      const [
        overviewData,
        topData,
        mostCommentedData,
        recentData,
        seriesData,
      ] = await Promise.all([
        adminApi.getAnalyticsOverview(days),
        adminApi.getAnalyticsTopContent(days, 10),
        adminApi.getAnalyticsTopContent(days, 5, { metric: "comments" }),
        adminApi.getAnalyticsRecentContent(days, 6),
        adminApi.getAnalyticsTimeSeries({ days }),
      ]);

      if (requestId !== requestIdRef.current) return;

      setOverview(overviewData);
      setTop(topData);
      setMostCommented(mostCommentedData);
      setRecent(recentData);
      setSeries(seriesData);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to load analytics.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsDataLoading(false);
      }
    }
  }, [days, router]);

  const loadRanking = useCallback(async () => {
    const requestId = ++rankingRequestIdRef.current;
    setIsRankingLoading(true);
    setRankingError("");

    try {
      const data = await adminApi.getAnalyticsTopContent(days, 20, {
        metric: rankingMetric,
      });

      if (requestId !== rankingRequestIdRef.current) return;
      setRanking(data);
    } catch (err) {
      if (requestId !== rankingRequestIdRef.current) return;

      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setRankingError(
        err instanceof Error ? err.message : "Failed to load top content.",
      );
    } finally {
      if (requestId === rankingRequestIdRef.current) {
        setIsRankingLoading(false);
      }
    }
  }, [days, rankingMetric, router]);

  const loadCategories = useCallback(async () => {
    const requestId = ++categoryRequestIdRef.current;
    setIsCategoryLoading(true);
    setCategoryError("");

    try {
      const data = await adminApi.getAnalyticsCategories({
        days,
        limit: 50,
        sort: categoryMetric,
      });

      if (requestId !== categoryRequestIdRef.current) return;
      setCategories(data);
    } catch (err) {
      if (requestId !== categoryRequestIdRef.current) return;

      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setCategoryError(
        err instanceof Error
          ? err.message
          : "Failed to load category performance.",
      );
    } finally {
      if (requestId === categoryRequestIdRef.current) {
        setIsCategoryLoading(false);
      }
    }
  }, [categoryMetric, days, router]);

  const loadSubscriptionActivity = useCallback(async () => {
    if (!canReadSubscriptions) {
      setSubscriptionActivity(null);
      setSubscriptionActivityError("");
      return;
    }

    const requestId = ++subscriptionActivityRequestIdRef.current;
    setIsSubscriptionActivityLoading(true);
    setSubscriptionActivityError("");

    try {
      const data = await adminApi.getSubscriptionActivity(8);

      if (requestId !== subscriptionActivityRequestIdRef.current) return;
      setSubscriptionActivity(data);
    } catch (err) {
      if (requestId !== subscriptionActivityRequestIdRef.current) return;

      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setSubscriptionActivityError(
        err instanceof Error
          ? err.message
          : "Failed to load subscription activity.",
      );
    } finally {
      if (requestId === subscriptionActivityRequestIdRef.current) {
        setIsSubscriptionActivityLoading(false);
      }
    }
  }, [canReadSubscriptions, router]);

  useEffect(() => {
    if (!session || !canReadSubscriptions) return;

    const timer = window.setTimeout(() => {
      void loadSubscriptionActivity();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, canReadSubscriptions, loadSubscriptionActivity]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, load]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, loadCategories]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void loadRanking();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, loadRanking]);

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch {
      setIsSigningOut(false);
    }
  }

  if (isSessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p className="text-sm text-slate-muted" role="status">
          Checking session…
        </p>
      </div>
    );
  }

  if (!session) return null;

  const hasTraffic = Boolean(overview && overview.totalViews > 0);
  const hasTrackingStarted =
    Boolean(overview?.trackingStartDate) ||
    Boolean(series?.trackingStartDate);

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
              Administration
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-semibold text-midnight">
              Content Analytics
            </h1>
            <p className="mt-1 text-sm text-slate-muted">
              Readership, engagement, newsletter growth, and category
              performance for published editorial content.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="analytics-period"
              className="text-sm text-slate-muted"
            >
              Period
            </label>
            <select
              id="analytics-period"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
            >
              {DAY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <Notice title="Analytics could not be loaded" tone="error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-midnight hover:bg-mist focus-ring"
            >
              Try again
            </button>
          </Notice>
        ) : null}

        {!error && isDataLoading && !overview ? <AnalyticsSkeleton /> : null}

        {!error && overview ? (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard label="Total Views" value={formatNumber(overview.totalViews)}>
                <ChangeIndicator
                  change={overview.comparison.viewChange}
                  percent={overview.comparison.viewChangePercent}
                />
              </SummaryCard>
              <SummaryCard
                label="Article Views"
                value={formatNumber(overview.articleViews)}
              />
              <SummaryCard
                label="Magazine Views"
                value={formatNumber(overview.magazineViews)}
              />
              <SummaryCard
                label="Total Shares"
                value={formatNumber(overview.totalShares)}
              >
                <ChangeIndicator
                  change={overview.comparison.shareChange}
                  percent={overview.comparison.shareChangePercent}
                />
              </SummaryCard>
            </div>

            <p className="mb-6 text-xs text-slate-muted">
              Approximate unique visitors:{" "}
              <span className="font-semibold text-midnight">
                {formatNumber(overview.approximateUniqueVisitors)}
              </span>
              . This is a privacy-preserving estimate based on hashed
              IP/user-agent pairs, not a count of confirmed people.
            </p>

            <div className="mb-6">
              <TrendCharts data={series} isLoading={isDataLoading} />
            </div>

            {canReadSubscriptions ? (
              <SubscriptionAnalytics
                summary={overview.subscriptions}
                series={series}
                activity={subscriptionActivity}
                isLoading={isDataLoading}
                isActivityLoading={isSubscriptionActivityLoading}
                activityError={subscriptionActivityError}
                onRetryActivity={() => void loadSubscriptionActivity()}
                days={days}
                previousNewSubscribers={
                  overview.comparison.previousNewSubscribers
                }
              />
            ) : null}

            {!hasTraffic ? (
              hasTrackingStarted ? (
                <Notice title="No traffic recorded during this period" tone="info">
                  No page views were recorded for published content during the
                  selected period. Try selecting a different date range.
                </Notice>
              ) : (
                <Notice title="No historical traffic yet" tone="info">
                  Historical traffic data from before view tracking was
                  introduced is unavailable. Traffic insights will appear as
                  new views are recorded.
                </Notice>
              )
            ) : null}

            <TopContentRanking
              data={ranking}
              days={days}
              metric={rankingMetric}
              onMetricChange={setRankingMetric}
              isLoading={isRankingLoading}
              error={rankingError}
              onRetry={() => void loadRanking()}
            />

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-white shadow-card">
                <div className="border-b border-line px-5 py-3">
                  <h2 className="text-sm font-semibold text-midnight">
                    Most-viewed articles
                  </h2>
                </div>
                {top && top.topArticles.length > 0 ? (
                  <ul className="divide-y divide-line">
                    {top.topArticles.map((article, index) => (
                      <li key={article.id}>
                        <Link
                          href={`/admin/analytics/article/${article.id}?days=${days}`}
                          className="flex items-center justify-between px-5 py-3 hover:bg-mist focus-ring"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className="text-xs text-slate-muted">
                              {index + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-midnight">
                                {article.title || "(Untitled)"}
                              </p>
                              {article.slug ? (
                                <p className="truncate text-xs text-slate-muted">
                                  /news/{article.slug}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span className="ml-4 text-sm font-semibold text-midnight">
                            {formatNumber(article.views)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-6 text-sm text-slate-muted">
                    No published article views in this period.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-line bg-white shadow-card">
                <div className="border-b border-line px-5 py-3">
                  <h2 className="text-sm font-semibold text-midnight">
                    Most-viewed magazines
                  </h2>
                </div>
                {top && top.topMagazines.length > 0 ? (
                  <ul className="divide-y divide-line">
                    {top.topMagazines.map((magazine, index) => (
                      <li key={magazine.id}>
                        <Link
                          href={`/admin/analytics/magazine/${magazine.id}?days=${days}`}
                          className="flex items-center justify-between px-5 py-3 hover:bg-mist focus-ring"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className="text-xs text-slate-muted">
                              {index + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-midnight">
                                {magazine.title || "Magazine"}
                                {magazine.issueNumber
                                  ? ` • Issue ${magazine.issueNumber}`
                                  : ""}
                              </p>
                              {magazine.slug ? (
                                <p className="truncate text-xs text-slate-muted">
                                  /magazines/{magazine.slug}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span className="ml-4 text-sm font-semibold text-midnight">
                            {formatNumber(magazine.views)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 py-6 text-sm text-slate-muted">
                    No published magazine views in this period.
                  </p>
                )}
              </div>
            </div>

            <CategoryPerformance
              data={categories}
              days={days}
              metric={categoryMetric}
              onMetricChange={setCategoryMetric}
              isLoading={isCategoryLoading}
              error={categoryError}
              onRetry={() => void loadCategories()}
            />

            <EditorialInsights
              mostCommented={mostCommented}
              recent={recent}
              days={days}
              isLoading={isDataLoading}
            />
          </>
        ) : null}

        {!error && !isDataLoading && !overview ? (
          <EmptyState
            eyebrow="Analytics"
            title="No analytics data available"
            description="Analytics will appear after published content has been viewed."
          />
        ) : null}
      </main>
    </div>
  );
}
