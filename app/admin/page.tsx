"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AdminApiError,
  adminApi,
  type AdminAnalyticsOverview,
  type AdminDashboardActivity,
  type AdminDashboardOperations,
  type AdminSessionData,
} from "@/lib/admin-api";
import { createMessagingSocket } from "@/lib/messaging-socket";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import {
  DashboardMetricCard,
  formatMetricNumber,
} from "@/app/admin/_components/dashboard-metric-card";
import { EditorialOperations } from "@/app/admin/_components/editorial-operations";
import { RecentActivity } from "@/app/admin/_components/recent-activity";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardLink {
  href: string;
  label: string;
  description: string;
  permission?: string;
  primary?: boolean;
}

const DAY_OPTIONS = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
  { value: 365, label: "Last 365 days" },
];

const dashboardLinks: DashboardLink[] = [
  {
    href: "/admin/content/articles",
    label: "Articles",
    description: "Create, edit, publish, and manage editorial articles.",
    primary: true,
  },
  {
    href: "/admin/content/categories",
    label: "Categories",
    description: "Manage publication categories and topic organization.",
  },
  {
    href: "/admin/content/magazines",
    label: "Magazines",
    description: "Upload and manage digital magazine editions.",
  },
  {
    href: "/admin/comments",
    label: "Comments",
    description: "Moderate reader comments on published articles.",
    permission: "comments:moderate",
  },
  {
    href: "/admin/messages",
    label: "Messages",
    description: "Manage guest conversations from the contact form.",
    permission: "messages:manage",
  },
  {
    href: "/admin/notifications",
    label: "Notifications",
    description: "View administrative activity notifications.",
  },
  {
    href: "/admin/subscriptions",
    label: "Subscriptions",
    description: "View subscriber lists and delivery status.",
    permission: "subscriptions:read",
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    description: "Track content views and readership trends.",
    permission: "content:manage",
  },
  {
    href: "/admin/media",
    label: "Media",
    description: "Upload and manage approved media assets.",
    permission: "media:manage",
  },
  {
    href: "/",
    label: "Public site",
    description: "Open the public-facing website.",
  },
];

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading dashboard analytics…</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-line bg-white p-5 shadow-card"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-9 w-20" />
            <Skeleton className="mt-3 h-3 w-32" />
            <Skeleton className="mt-4 h-8 w-full" />
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-line bg-white p-5 shadow-card"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-7 w-16" />
            <Skeleton className="mt-3 h-3 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminHomePage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [days, setDays] = useState(30);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activity, setActivity] = useState<AdminDashboardActivity | null>(null);
  const [isActivityLoading, setIsActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const [operations, setOperations] =
    useState<AdminDashboardOperations | null>(null);
  const [isOperationsLoading, setIsOperationsLoading] = useState(false);
  const [operationsError, setOperationsError] = useState("");
  const requestIdRef = useRef(0);
  const activityRequestIdRef = useRef(0);
  const operationsRequestIdRef = useRef(0);
  const [socket] = useState(() => createMessagingSocket());

  const canViewAnalytics = Boolean(
    session?.permissions.includes("content:manage"),
  );
  const currentOverview =
    overview?.periodDays === days ? overview : null;
  const periodLabel =
    DAY_OPTIONS.find((option) => option.value === days)?.label ??
    `Last ${days} days`;

  useEffect(() => {
    let isActive = true;

    adminApi
      .me()
      .then((data) => {
        if (isActive) setSession(data);
      })
      .catch((requestError) => {
        if (!isActive) return;

        if (
          requestError instanceof AdminApiError &&
          requestError.status === 401
        ) {
          router.replace("/admin/login");
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : "The administration session could not be loaded.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [router]);

  useEffect(() => {
    if (!session) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  const loadAnalytics = useCallback(async () => {
    if (!canViewAnalytics) return;

    const requestId = ++requestIdRef.current;
    setIsDataLoading(true);
    setError("");

    try {
      const data = await adminApi.getAnalyticsOverview(days);

      if (requestId !== requestIdRef.current) return;

      setOverview(data);
      setLastUpdated(new Date());
    } catch (requestError) {
      if (requestId !== requestIdRef.current) return;

      if (
        requestError instanceof AdminApiError &&
        requestError.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Dashboard analytics could not be loaded.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsDataLoading(false);
      }
    }
  }, [canViewAnalytics, days, router]);

  useEffect(() => {
    if (!session || !canViewAnalytics) return;

    const timer = window.setTimeout(() => {
      void loadAnalytics();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, canViewAnalytics, loadAnalytics]);

  const loadActivity = useCallback(async () => {
    const requestId = ++activityRequestIdRef.current;
    setIsActivityLoading(true);
    setActivityError("");

    try {
      const data = await adminApi.getDashboardActivity(12);

      if (requestId !== activityRequestIdRef.current) return;

      setActivity(data);
    } catch (requestError) {
      if (requestId !== activityRequestIdRef.current) return;

      if (
        requestError instanceof AdminApiError &&
        requestError.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      setActivityError(
        requestError instanceof Error
          ? requestError.message
          : "Recent editorial activity could not be loaded.",
      );
    } finally {
      if (requestId === activityRequestIdRef.current) {
        setIsActivityLoading(false);
      }
    }
  }, [router]);

  const loadOperations = useCallback(async () => {
    const requestId = ++operationsRequestIdRef.current;
    setIsOperationsLoading(true);
    setOperationsError("");

    try {
      const data = await adminApi.getDashboardOperations();

      if (requestId !== operationsRequestIdRef.current) return;

      setOperations(data);
    } catch (requestError) {
      if (requestId !== operationsRequestIdRef.current) return;

      if (
        requestError instanceof AdminApiError &&
        requestError.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      setOperationsError(
        requestError instanceof Error
          ? requestError.message
          : "Editorial operations could not be loaded.",
      );
    } finally {
      if (requestId === operationsRequestIdRef.current) {
        setIsOperationsLoading(false);
      }
    }
  }, [router]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void loadActivity();
      void loadOperations();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, loadActivity, loadOperations]);

  async function handleLogout() {
    setIsSigningOut(true);
    setError("");

    try {
      await adminApi.logout();
      router.replace("/admin/login");
      router.refresh();
    } catch (requestError) {
      if (
        requestError instanceof AdminApiError &&
        requestError.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Sign out could not be completed.",
      );
      setIsSigningOut(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p
          className="animate-fade-in flex items-center gap-3 text-sm font-medium text-slate-muted"
          role="status"
          aria-live="polite"
        >
          <span
            className="size-4 animate-spin rounded-full border-2 border-line border-t-midnight motion-reduce:animate-none"
            aria-hidden="true"
          />
          Checking session…
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist px-6">
        <div className="animate-fade-in max-w-md text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
            Administration
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold text-midnight">
            Session unavailable
          </h1>
          <p className="mt-3 text-slate-muted">
            {error || "Your session could not be verified."}
          </p>
          <Link
            href="/admin/login"
            className="btn-transition mt-6 inline-flex items-center gap-2 rounded-full bg-midnight px-6 py-2.5 text-sm font-semibold text-white hover:bg-midnight-soft focus-ring"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const visibleLinks = dashboardLinks.filter(
    (link) => !link.permission || session.permissions.includes(link.permission),
  );
  const engagementRate = currentOverview?.engagement.engagementRate ?? null;
  const previousEngagementRate =
    currentOverview?.engagement.previous.engagementRate ?? null;
  const hasNoActivity = Boolean(
    currentOverview &&
      currentOverview.totalViews === 0 &&
      currentOverview.engagement.engagementActions === 0 &&
      currentOverview.subscriptions.newInPeriod === 0,
  );

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Welcome section ─────────────────────────────────────────────── */}
        <section
          aria-labelledby="welcome-heading"
          className="mb-7 overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8"
        >
          <p
            className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink"
          >
            Administration
          </p>
          <h1
            id="welcome-heading"
            className="mt-2 font-editorial text-2xl font-semibold leading-tight sm:text-3xl"
            style={{ color: "#142B45" }}
          >
            {session.user.displayName
              ? `Welcome back, ${session.user.displayName}!`
              : "Welcome to your dashboard."}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-muted">
            Here&apos;s an overview of The Middle Belt Voice and the latest
            activity across your platform.
          </p>
        </section>

        <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
              Editorial operations
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-semibold text-midnight sm:text-4xl">
              Dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-muted">
              Welcome back, {session.user.displayName}. Here is the current
              state of the publication and its recent readership activity.
            </p>
            <p className="mt-1 text-xs text-slate-muted">
              Signed in as{" "}
              <span className="font-medium text-charcoal">
                {session.user.role.name}
              </span>
            </p>
          </div>

          {canViewAnalytics ? (
            <div className="flex flex-col gap-2 sm:items-end">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="dashboard-period"
                  className="text-xs font-semibold uppercase tracking-wide text-slate-muted"
                >
                  Date range
                </label>
                <select
                  id="dashboard-period"
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value))}
                  className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
                  aria-describedby="dashboard-period-status"
                >
                  {DAY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <p
                id="dashboard-period-status"
                className="text-xs text-slate-muted"
                role="status"
                aria-live="polite"
              >
                {isDataLoading ? (
                  "Updating…"
                ) : !currentOverview ? (
                  error
                    ? "The latest update failed."
                    : "Waiting for the latest data…"
                ) : lastUpdated ? (
                  <>
                    Last updated{" "}
                    <time dateTime={lastUpdated.toISOString()}>
                      {dateTimeFormatter.format(lastUpdated)}
                    </time>
                  </>
                ) : (
                  "Analytics have not loaded yet."
                )}
              </p>
            </div>
          ) : null}
        </div>

        {error ? (
          <div role="alert" className="mb-6">
            <Notice title="Dashboard data could not be loaded" tone="error">
              <p>{error}</p>
              {canViewAnalytics ? (
                <button
                  type="button"
                  onClick={() => void loadAnalytics()}
                  className="btn-transition mt-3 rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-midnight hover:bg-mist focus-ring"
                >
                  Try again
                </button>
              ) : null}
            </Notice>
          </div>
        ) : null}

        {canViewAnalytics ? (
          <>
            {!currentOverview && !error ? <DashboardSkeleton /> : null}

            {currentOverview ? (
              <>
                <section
                  aria-labelledby="performance-heading"
                  className="animate-fade-up"
                >
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2
                        id="performance-heading"
                        className="font-editorial text-xl font-semibold text-midnight"
                      >
                        Performance
                      </h2>
                      <p className="mt-1 text-sm text-slate-muted">
                        {periodLabel}. Metrics update when the date range
                        changes.
                      </p>
                    </div>
                    {isDataLoading ? (
                      <span className="text-xs text-slate-muted" role="status">
                        Updating…
                      </span>
                    ) : null}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <DashboardMetricCard
                      label="Published content"
                      value={formatMetricNumber(
                        currentOverview.content.publishedContent,
                      )}
                      scope="Current"
                      description={`${formatMetricNumber(
                        currentOverview.content.publishedArticles,
                      )} articles · ${formatMetricNumber(
                        currentOverview.content.publishedMagazines,
                      )} magazines`}
                      footnote="Currently eligible for public reading."
                    />
                    <DashboardMetricCard
                      label="Total views"
                      value={formatMetricNumber(currentOverview.totalViews)}
                      scope="Period"
                      comparison={{
                        previous:
                          currentOverview.comparison.previousTotalViews,
                        change: currentOverview.comparison.viewChange,
                        percent:
                          currentOverview.comparison.viewChangePercent,
                      }}
                      footnote={`All-time views: ${formatMetricNumber(
                        currentOverview.allTimeViews,
                      )}`}
                    />
                    <DashboardMetricCard
                      label="Engagement actions"
                      value={formatMetricNumber(
                        currentOverview.engagement.engagementActions,
                      )}
                      scope="Period"
                      comparison={{
                        previous:
                          currentOverview.comparison
                            .previousEngagementActions,
                        change: currentOverview.comparison.engagementChange,
                        percent:
                          currentOverview.comparison
                            .engagementChangePercent,
                      }}
                      footnote={`${formatMetricNumber(
                        currentOverview.engagement.likes,
                      )} likes · ${formatMetricNumber(
                        currentOverview.engagement.approvedComments,
                      )} comments · ${formatMetricNumber(
                        currentOverview.engagement.shares,
                      )} shares`}
                    />
                    <DashboardMetricCard
                      label="Engagement rate"
                      value={
                        engagementRate === null
                          ? "—"
                          : `${formatMetricNumber(engagementRate)}%`
                      }
                      scope="Period"
                      description={
                        engagementRate === null
                          ? "No views were recorded in this period."
                          : previousEngagementRate === null
                            ? "No prior-period engagement-rate baseline."
                            : "Engagement actions per 100 views."
                      }
                      comparison={
                        engagementRate !== null &&
                        previousEngagementRate !== null
                          ? {
                              previous: previousEngagementRate,
                              change:
                                engagementRate - previousEngagementRate,
                              percent: null,
                              unit: "percentage-point",
                            }
                          : undefined
                      }
                    />
                  </div>
                </section>

                <section
                  aria-labelledby="publishing-heading"
                  className="animate-fade-up animation-delay-100 mt-8"
                >
                  <div className="mb-4">
                    <h2
                      id="publishing-heading"
                      className="font-editorial text-xl font-semibold text-midnight"
                    >
                      Publishing and audience
                    </h2>
                    <p className="mt-1 text-sm text-slate-muted">
                      Current publication status alongside the selected
                      period.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <DashboardMetricCard
                      label="Published articles"
                      value={formatMetricNumber(
                        currentOverview.content.publishedArticles,
                      )}
                      scope="Current"
                    />
                    <DashboardMetricCard
                      label="Published magazines"
                      value={formatMetricNumber(
                        currentOverview.content.publishedMagazines,
                      )}
                      scope="Current"
                    />
                    <DashboardMetricCard
                      label="Drafts"
                      value={formatMetricNumber(
                        currentOverview.content.draftArticles +
                          currentOverview.content.draftMagazines,
                      )}
                      scope="Current"
                      description={`Articles: ${formatMetricNumber(
                        currentOverview.content.draftArticles,
                      )} · Magazines: ${formatMetricNumber(
                        currentOverview.content.draftMagazines,
                      )}`}
                      footnote={`${formatMetricNumber(
                        currentOverview.content.reviewArticles,
                      )} articles awaiting review`}
                    />
                    <DashboardMetricCard
                      label="Scheduled"
                      value={formatMetricNumber(
                        currentOverview.content.scheduledArticles,
                      )}
                      scope="Current"
                      description="Articles queued for future publication."
                    />
                    <DashboardMetricCard
                      label="Active subscribers"
                      value={formatMetricNumber(
                        currentOverview.subscriptions.active,
                      )}
                      scope="Current"
                      description={`${formatMetricNumber(
                        currentOverview.subscriptions.total,
                      )} total subscriber records`}
                    />
                    <DashboardMetricCard
                      label="New subscribers"
                      value={formatMetricNumber(
                        currentOverview.subscriptions.newInPeriod,
                      )}
                      scope="Period"
                      comparison={{
                        previous:
                          currentOverview.comparison
                            .previousNewSubscribers,
                        change:
                          currentOverview.comparison.subscriberChange,
                        percent:
                          currentOverview.comparison
                            .subscriberChangePercent,
                      }}
                      footnote={`${formatMetricNumber(
                        currentOverview.subscriptions.unsubscribedInPeriod,
                      )} unsubscribed · ${
                        currentOverview.subscriptions.netInPeriod >= 0
                          ? "+"
                          : ""
                      }${formatMetricNumber(
                        currentOverview.subscriptions.netInPeriod,
                      )} net`}
                    />
                  </div>
                </section>

                {hasNoActivity ? (
                  <div className="mt-6">
                    <Notice
                      title="No reader activity in this period"
                      tone="info"
                    >
                      <p>
                        No views, engagement actions, or new subscriptions
                        were recorded for this date range. Historical analytics
                        begin when view tracking was introduced, so earlier
                        activity cannot be reconstructed.
                      </p>
                      <Link
                        href="/admin/analytics"
                        className="mt-3 inline-flex font-semibold text-midnight underline decoration-line underline-offset-4 hover:decoration-midnight focus-ring"
                      >
                        Open content analytics
                      </Link>
                    </Notice>
                  </div>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <div className="mb-6">
            <Notice title="Analytics restricted" tone="info">
              <p>
                Your role can use the available publishing tools, but the
                readership summary requires the{" "}
                <code className="font-mono text-xs">content:manage</code>{" "}
                permission.
              </p>
            </Notice>
          </div>
        )}

        <EditorialOperations
          operations={operations}
          isLoading={isOperationsLoading}
          error={operationsError}
          onRetry={() => void loadOperations()}
        />

        <div className="animate-fade-up animation-delay-200 mt-8">
          <RecentActivity
            activity={activity}
            isLoading={isActivityLoading}
            error={activityError}
            onRetry={() => void loadActivity()}
          />
        </div>

        <section
          aria-labelledby="manage-heading"
          className="animate-fade-up animation-delay-200 mt-10"
        >
          <div className="mb-4">
            <h2
              id="manage-heading"
              className="font-editorial text-xl font-semibold text-midnight"
            >
              Manage the publication
            </h2>
            <p className="mt-1 text-sm text-slate-muted">
              Open an editorial tool or view the public website.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={[
                  "card-hover group flex flex-col rounded-xl border p-5",
                  link.primary
                    ? "border-midnight/20 bg-midnight text-white hover:border-midnight/40 hover:bg-midnight-soft hover:shadow-card-hover"
                    : "border-line bg-white shadow-card hover:border-midnight/15 hover:shadow-card-hover",
                ].join(" ")}
              >
                <span
                  className={[
                    "text-sm font-semibold",
                    link.primary ? "text-white" : "text-midnight",
                  ].join(" ")}
                >
                  {link.label}
                </span>
                <span
                  className={[
                    "mt-1.5 text-xs leading-relaxed",
                    link.primary ? "text-white/60" : "text-slate-muted",
                  ].join(" ")}
                >
                  {link.description}
                </span>
                <span
                  aria-hidden="true"
                  className={[
                    "mt-auto pt-4 text-xs font-semibold transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none",
                    link.primary
                      ? "text-gold-soft/70 group-hover:text-gold-soft"
                      : "text-slate-muted group-hover:text-midnight",
                  ].join(" ")}
                >
                  Open &rarr;
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
