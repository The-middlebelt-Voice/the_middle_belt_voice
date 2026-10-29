"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AdminApiError,
  adminApi,
  type AdminAnalyticsContentDetail,
  type AdminAnalyticsContentType,
  type AdminSessionData,
} from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { createMessagingSocket } from "@/lib/messaging-socket";
import {
  formatAnalyticsBucketLabel,
  formatAnalyticsDate,
  formatAnalyticsNumber,
  formatAnalyticsRate,
  shouldShowAnalyticsLabel,
} from "../../_components/format";

const DAY_OPTIONS = [7, 30, 90, 365];

function isContentType(
  value: string | string[] | undefined,
): value is AdminAnalyticsContentType {
  return value === "article" || value === "magazine";
}

function resolveInitialDays(value: string | null): number {
  const parsed = Number(value);
  return DAY_OPTIONS.includes(parsed) ? parsed : 30;
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
        {label}
      </p>
      <p className="mt-2 text-3xl font-semibold text-midnight">{value}</p>
      {hint ? (
        <p className={`mt-2 text-xs ${tone ?? "text-slate-muted"}`}>{hint}</p>
      ) : null}
    </div>
  );
}

function ChangeHint({
  change,
  percent,
  label,
}: {
  change: number;
  percent: number | null;
  label: string;
}) {
  if (change === 0) {
    return <span>No change {label}</span>;
  }

  return (
    <span className={change > 0 ? "text-success" : "text-error"}>
      {change > 0 ? "+" : ""}
      {formatAnalyticsNumber(change)}
      {percent !== null
        ? ` (${percent > 0 ? "+" : ""}${percent}%)`
        : ""}{" "}
      {label}
    </span>
  );
}

export default function ContentAnalyticsClient() {
  const router = useRouter();
  const params = useParams<{ contentType: string; id: string }>();
  const searchParams = useSearchParams();
  const contentType = params?.contentType;
  const id = params?.id;
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [detail, setDetail] = useState<AdminAnalyticsContentDetail | null>(null);
  const [days, setDays] = useState(() =>
    resolveInitialDays(searchParams.get("days")),
  );
  const [error, setError] = useState("");
  const [socket] = useState(() => createMessagingSocket());
  const [isSigningOut, setIsSigningOut] = useState(false);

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
    if (!isContentType(contentType) || typeof id !== "string") {
      setError("Invalid content analytics destination.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const data = await adminApi.getContentAnalytics(contentType, id, days);
      setDetail(data);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Content analytics could not be loaded.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [contentType, days, id, router]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, load]);

  const maxViews = useMemo(
    () =>
      detail?.viewsByDay.length
        ? Math.max(...detail.viewsByDay.map((day) => day.views), 1)
        : 1,
    [detail],
  );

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

  const granularity = detail?.period.granularity ?? "day";
  const contentTrackingStarted = Boolean(detail?.trackingStartDate);

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <Link
            href="/admin/analytics"
            className="text-sm font-semibold text-slate-muted hover:text-midnight focus-ring"
          >
            ← All analytics
          </Link>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
                {contentType === "magazine" ? "Magazine" : "Article"} analytics
              </p>
              <h1 className="mt-1 font-editorial text-2xl font-semibold text-midnight">
                {detail?.title ?? "Content analytics"}
              </h1>
              {detail ? (
                <p className="mt-1 text-sm text-slate-muted">
                  {detail.status}
                  {detail.publishedAt
                    ? ` • published ${formatAnalyticsDate(detail.publishedAt)}`
                    : " • not published"}
                  {detail.category ? ` • ${detail.category.name}` : ""}
                  {detail.editionNumber
                    ? ` • Issue ${detail.editionNumber}`
                    : ""}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="content-period"
                className="text-sm text-slate-muted"
              >
                Period
              </label>
              <select
                id="content-period"
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
                className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
              >
                {DAY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    Last {option} days
                  </option>
                ))}
              </select>
            </div>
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

        {isLoading && !detail ? (
          <div aria-live="polite" aria-busy="true">
            <span className="sr-only">Loading content analytics…</span>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-line bg-white p-5 shadow-card"
                >
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-4 h-8 w-16" />
                </div>
              ))}
            </div>
            <Skeleton className="mt-6 h-64 w-full" />
          </div>
        ) : null}

        {detail ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                label="Views"
                value={formatAnalyticsNumber(detail.totalViews)}
                hint={`${formatAnalyticsNumber(detail.previousViews)} in the previous period`}
              />
              <StatCard
                label="Likes"
                value={formatAnalyticsNumber(detail.totalLikes)}
              />
              <StatCard
                label="Approved comments"
                value={formatAnalyticsNumber(detail.totalComments)}
              />
              <StatCard
                label="Shares"
                value={formatAnalyticsNumber(detail.totalShares)}
              />
              <StatCard
                label="Engagement rate"
                value={formatAnalyticsRate(detail.engagementRate)}
                hint={`${formatAnalyticsNumber(detail.engagementActions)} engagement actions`}
              />
              <StatCard
                label="Change in views"
                value={`${detail.viewChange > 0 ? "+" : ""}${formatAnalyticsNumber(detail.viewChange)}`}
                hint={
                  <ChangeHint
                    change={detail.viewChange}
                    percent={detail.viewChangePercent}
                    label="vs previous period"
                  />
                }
              />
            </div>

            {!contentTrackingStarted ? (
              <div className="mt-4 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
                <strong className="font-semibold text-midnight">
                  No historical traffic yet.
                </strong>{" "}
                Historical traffic data from before view tracking was introduced
                is unavailable. Traffic insights will appear as new views are
                recorded.
              </div>
            ) : null}

            <div className="mt-6 rounded-xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-midnight">
                    Views over time
                  </h2>
                  <p className="mt-1 text-xs text-slate-muted">
                    {formatAnalyticsNumber(detail.totalViews)} page views by{" "}
                    {granularity} in the selected period.
                  </p>
                </div>
                {isLoading ? (
                  <span className="text-xs text-slate-muted" role="status">
                    Updating…
                  </span>
                ) : null}
              </div>
              {detail.viewsByDay.length > 0 ? (
                <div
                  className="mt-4 flex h-56 items-end gap-1"
                  role="img"
                  aria-label={`Bar chart of page views by ${granularity}`}
                >
                  {detail.viewsByDay.map((day, index) => (
                    <div
                      key={day.date}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div
                        className="w-full rounded-t bg-midnight/80"
                        style={{
                          height: `${Math.max((day.views / maxViews) * 100, day.views > 0 ? 2 : 0)}%`,
                        }}
                        title={`${formatAnalyticsNumber(day.views)} views, ${formatAnalyticsNumber(day.likes)} likes, ${formatAnalyticsNumber(day.comments)} approved comments, ${formatAnalyticsNumber(day.shares)} shares for ${formatAnalyticsBucketLabel(day.date, granularity)}`}
                      />
                      <span className="min-h-3 whitespace-nowrap text-[10px] text-slate-muted">
                        {shouldShowAnalyticsLabel(
                          index,
                          detail.viewsByDay.length,
                        )
                          ? formatAnalyticsBucketLabel(day.date, granularity)
                          : ""}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-muted">
                  {contentTrackingStarted
                    ? "No views were recorded for this content in the selected period."
                    : "Historical traffic data from before view tracking was introduced is unavailable. Traffic insights will appear as new views are recorded."}
                </p>
              )}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-line bg-white shadow-card">
                <div className="border-b border-line px-5 py-3">
                  <h2 className="text-sm font-semibold text-midnight">
                    Engagement
                  </h2>
                </div>
                <dl className="divide-y divide-line">
                  <div className="flex items-center justify-between px-5 py-3 text-sm">
                    <dt className="text-slate-muted">Likes</dt>
                    <dd className="font-semibold text-midnight">
                      {formatAnalyticsNumber(detail.totalLikes)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3 text-sm">
                    <dt className="text-slate-muted">Approved comments</dt>
                    <dd className="font-semibold text-midnight">
                      {formatAnalyticsNumber(detail.totalComments)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3 text-sm">
                    <dt className="text-slate-muted">Shares</dt>
                    <dd className="font-semibold text-midnight">
                      {formatAnalyticsNumber(detail.totalShares)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3 text-sm">
                    <dt className="text-slate-muted">Engagement actions</dt>
                    <dd className="font-semibold text-midnight">
                      {formatAnalyticsNumber(detail.engagementActions)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3 text-sm">
                    <dt className="text-slate-muted">Engagement rate</dt>
                    <dd className="font-semibold text-midnight">
                      {formatAnalyticsRate(detail.engagementRate)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-line bg-white shadow-card">
                <div className="border-b border-line px-5 py-3">
                  <h2 className="text-sm font-semibold text-midnight">
                    Category performance
                  </h2>
                </div>
                {detail.categoryPerformance ? (
                  <div className="px-5 py-4">
                    <Link
                      href={`/categories/${detail.categoryPerformance.slug}`}
                      className="text-sm font-semibold text-midnight underline-offset-4 hover:underline focus-ring"
                    >
                      {detail.categoryPerformance.name}
                    </Link>
                    <dl className="mt-4 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-muted">Published articles</dt>
                        <dd className="font-semibold text-midnight">
                          {formatAnalyticsNumber(
                            detail.categoryPerformance.publishedArticles,
                          )}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-muted">Category views</dt>
                        <dd className="font-semibold text-midnight">
                          {formatAnalyticsNumber(
                            detail.categoryPerformance.views,
                          )}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-muted">
                          Engagement actions
                        </dt>
                        <dd className="font-semibold text-midnight">
                          {formatAnalyticsNumber(
                            detail.categoryPerformance.engagementActions,
                          )}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-muted">Engagement rate</dt>
                        <dd className="font-semibold text-midnight">
                          {formatAnalyticsRate(
                            detail.categoryPerformance.engagementRate,
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <p className="px-5 py-6 text-sm text-slate-muted">
                    {contentType === "magazine"
                      ? "Magazines are not assigned to editorial categories."
                      : "This article is not assigned to a category."}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-line bg-white shadow-card">
              <div className="border-b border-line px-5 py-3">
                <h2 className="text-sm font-semibold text-midnight">
                  Shares by platform
                </h2>
              </div>
              {detail.sharesByPlatform.length > 0 ? (
                <ul className="divide-y divide-line">
                  {detail.sharesByPlatform.map((row) => (
                    <li
                      key={row.platform}
                      className="flex items-center justify-between px-5 py-3 text-sm"
                    >
                      <span className="capitalize text-midnight">
                        {row.platform}
                      </span>
                      <span className="font-semibold text-midnight">
                        {formatAnalyticsNumber(row.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-6 text-sm text-slate-muted">
                  No shares recorded for this period.
                </p>
              )}
            </div>

            <p className="mt-6 text-xs text-slate-muted">
              These figures follow the same definitions as the website
              analytics dashboard. Public article and magazine pages are
              tracked through the public analytics endpoint; opening admin
              pages does not create readership events.
            </p>
          </>
        ) : null}
      </main>
    </div>
  );
}
