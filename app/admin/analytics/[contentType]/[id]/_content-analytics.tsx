"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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


const DAY_OPTIONS = [7, 30, 90, 365];

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

function isContentType(value: string | string[] | undefined): value is AdminAnalyticsContentType {
  return value === "article" || value === "magazine";
}

export default function ContentAnalyticsClient() {
  const router = useRouter();
  const params = useParams<{ contentType: string; id: string }>();
  const contentType = params?.contentType;
  const id = params?.id;
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [detail, setDetail] = useState<AdminAnalyticsContentDetail | null>(null);
  const [days, setDays] = useState(30);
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
        err instanceof Error ? err.message : "Content analytics could not be loaded.",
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

  const maxDaily = detail?.viewsByDay.length
    ? Math.max(...detail.viewsByDay.map((day) => day.views), 1)
    : 1;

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
                    ? ` • published ${new Date(detail.publishedAt).toLocaleDateString()}`
                    : ""}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="content-period" className="text-sm text-slate-muted">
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
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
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
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-white p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
                  Views
                </p>
                <p className="mt-2 text-3xl font-semibold text-midnight">
                  {formatNumber(detail.totalViews)}
                </p>
                <p className="mt-2 text-xs text-slate-muted">
                  {detail.viewChangePercent !== null
                    ? `${detail.viewChange > 0 ? "+" : ""}${detail.viewChangePercent}% vs previous period`
                    : "No previous-period baseline"}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-white p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
                  Shares
                </p>
                <p className="mt-2 text-3xl font-semibold text-midnight">
                  {formatNumber(detail.totalShares)}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-white p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
                  Previous period views
                </p>
                <p className="mt-2 text-3xl font-semibold text-midnight">
                  {formatNumber(detail.previousViews)}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-midnight">
                  Views and shares over time
                </h2>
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
                  aria-label="Bar chart of daily views with share markers"
                >
                  {detail.viewsByDay.map((day) => (
                    <div
                      key={day.date}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex w-full flex-1 items-end justify-center gap-0.5">
                        <div
                          className="w-1/2 rounded-t bg-midnight/80"
                          style={{
                            height: `${Math.max((day.views / maxDaily) * 100, 2)}%`,
                          }}
                          title={`${formatNumber(day.views)} views on ${new Date(day.date).toLocaleDateString()}`}
                        />
                        {day.shares > 0 ? (
                          <div
                            className="w-1/4 rounded-t bg-gold"
                            style={{
                              height: `${Math.max((day.shares / maxDaily) * 100, 2)}%`,
                            }}
                            title={`${formatNumber(day.shares)} shares on ${new Date(day.date).toLocaleDateString()}`}
                          />
                        ) : null}
                      </div>
                      <span className="hidden text-[10px] text-slate-muted sm:block">
                        {new Date(day.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-muted">
                  No views or shares were recorded for this content in the
                  selected period.
                </p>
              )}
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
                        {formatNumber(row.count)}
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
          </>
        ) : null}
      </main>
    </div>
  );
}
