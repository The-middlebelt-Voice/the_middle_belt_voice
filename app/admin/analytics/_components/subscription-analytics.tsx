import Link from "next/link";
import type {
  AdminAnalyticsOverview,
  AdminAnalyticsTimeSeries,
  AdminSubscriptionActivity,
} from "@/lib/admin-api";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAnalyticsBucketLabel,
  formatAnalyticsNumber,
  formatAnalyticsRate,
  shouldShowAnalyticsLabel,
} from "./format";

type SubscriptionSummary = AdminAnalyticsOverview["subscriptions"];

const ACTIVITY_LABELS: Record<string, string> = {
  "subscription.requested": "Subscription requested",
  "subscription.verification_resent": "Verification email resent",
  "subscription.verified": "Email address confirmed",
  "subscription.manage_link_issued": "Preference link issued",
  "subscription.preferences_updated": "Preferences updated",
  "subscription.unsubscribed": "Unsubscribed",
};

function activityLabel(action: string): string {
  return (
    ACTIVITY_LABELS[action] ??
    action.replace(/^subscription\./, "").replaceAll("_", " ")
  );
}

function formatActivityTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown time";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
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
      {children ? <div className="mt-2 text-xs text-slate-muted">{children}</div> : null}
    </div>
  );
}

function barHeight(value: number, max: number): string {
  if (value === 0) return "0%";
  return `${Math.max((Math.abs(value) / max) * 50, 1)}%`;
}

function GrowthChart({
  data,
  isLoading,
}: {
  data: AdminAnalyticsTimeSeries | null;
  isLoading: boolean;
}) {
  if (!data) {
    return (
      <div className="rounded-xl border border-line bg-white p-5 shadow-card">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="mt-2 h-3 w-72 max-w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    );
  }

  const points = data.subscriptions;
  const hasSubscriptions = points.some(
    (point) =>
      point.active > 0 ||
      point.newSubscriptions > 0 ||
      point.unsubscribed > 0 ||
      point.net !== 0,
  );

  if (!hasSubscriptions) {
    return (
      <div className="rounded-xl border border-line bg-white p-5 shadow-card">
        <h3 className="text-sm font-semibold text-midnight">Subscriber growth</h3>
        <p className="mt-6 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
          No subscription records were active or changed in this period.
        </p>
      </div>
    );
  }

  const maxFlow = Math.max(
    ...points.flatMap((point) => [
      point.newSubscriptions,
      point.unsubscribed,
      Math.abs(point.net),
    ]),
    1,
  );
  const maxActive = Math.max(...points.map((point) => point.active), 1);
  const granularity = data.period.granularity;

  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-midnight">
            Subscriber growth
          </h3>
          <p className="mt-1 text-xs text-slate-muted">
            New, unsubscribed, and net records by {granularity}. Active
            subscribers are shown at the end of each bucket.
          </p>
        </div>
        {isLoading ? (
          <span className="text-xs text-slate-muted" role="status">
            Updating…
          </span>
        ) : null}
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold text-slate-muted">
          New, unsubscribed, and net records
        </p>
        <div
          className="relative mt-2 flex h-40 items-stretch gap-1 border-y border-line/60"
          role="img"
          aria-label={`Bar chart of new, unsubscribed, and net subscription records by ${granularity}`}
        >
          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-line" />
          {points.map((point) => (
            <div key={point.date} className="relative h-full min-w-0 flex-1">
              <span
                className="absolute rounded-t bg-midnight"
                style={{
                  left: "6%",
                  width: "24%",
                  bottom: "50%",
                  height: barHeight(point.newSubscriptions, maxFlow),
                }}
                title={`${formatAnalyticsNumber(point.newSubscriptions)} new records for ${formatAnalyticsBucketLabel(point.date, granularity)}`}
              />
              <span
                className="absolute rounded-b bg-error/70"
                style={{
                  left: "38%",
                  width: "24%",
                  top: "50%",
                  height: barHeight(point.unsubscribed, maxFlow),
                }}
                title={`${formatAnalyticsNumber(point.unsubscribed)} unsubscribed records for ${formatAnalyticsBucketLabel(point.date, granularity)}`}
              />
              <span
                className={`absolute bg-gold ${point.net >= 0 ? "rounded-t" : "rounded-b"}`}
                style={{
                  left: "70%",
                  width: "24%",
                  ...(point.net >= 0
                    ? { bottom: "50%" }
                    : { top: "50%" }),
                  height: barHeight(point.net, maxFlow),
                }}
                title={`${point.net >= 0 ? "+" : ""}${formatAnalyticsNumber(point.net)} net records for ${formatAnalyticsBucketLabel(point.date, granularity)}`}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {points.map((point, index) => (
            <span
              key={point.date}
              className="min-w-0 flex-1 whitespace-nowrap text-center text-[10px] text-slate-muted"
            >
              {shouldShowAnalyticsLabel(index, points.length)
                ? formatAnalyticsBucketLabel(point.date, granularity)
                : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold text-slate-muted">
          Active subscribers
        </p>
        <div
          className="mt-2 flex h-28 items-end gap-1"
          role="img"
          aria-label={`Bar chart of active subscribers at the end of each ${granularity} bucket`}
        >
          {points.map((point) => (
            <div
              key={point.date}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              <span
                className="w-full rounded-t bg-success/80"
                style={{
                  height: point.active > 0 ? `${Math.max((point.active / maxActive) * 100, 2)}%` : "0%",
                }}
                title={`${formatAnalyticsNumber(point.active)} active subscribers at the end of ${formatAnalyticsBucketLabel(point.date, granularity)}`}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-midnight" />
          New records
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-error/70" />
          Unsubscribed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-gold" />
          Net records
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success/80" />
          Active subscribers
        </span>
      </div>
    </div>
  );
}

function ActivityList({
  activity,
  isLoading,
  error,
  onRetry,
}: {
  activity: AdminSubscriptionActivity[] | null;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-line bg-white shadow-card">
      <div className="border-b border-line px-5 py-3">
        <h3 className="text-sm font-semibold text-midnight">
          Recent subscription activity
        </h3>
        <p className="mt-1 text-xs text-slate-muted">
          Latest events across all subscriber records. Email addresses are
          masked.
        </p>
      </div>

      {error ? (
        <div className="p-5">
          <Notice title="Activity could not be loaded" tone="error">
            <p>{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-midnight hover:bg-mist focus-ring"
            >
              Try again
            </button>
          </Notice>
        </div>
      ) : null}

      {!error && isLoading && !activity ? (
        <div className="space-y-4 p-5" aria-busy="true">
          <span className="sr-only">Loading subscription activity…</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="h-3 w-36" />
              <Skeleton className="mt-2 h-3 w-48 max-w-full" />
            </div>
          ))}
        </div>
      ) : null}

      {!error && activity && activity.length > 0 ? (
        <ul className="divide-y divide-line">
          {activity.map((event) => (
            <li key={event.id} className="px-5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-midnight">
                    {activityLabel(event.action)}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-muted">
                    {event.email ?? "Subscriber record unavailable"}
                    {event.actor ? ` • by ${event.actor.displayName}` : ""}
                  </p>
                </div>
                <time
                  dateTime={event.createdAt}
                  className="shrink-0 text-xs text-slate-muted"
                >
                  {formatActivityTime(event.createdAt)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {!error && activity && activity.length === 0 ? (
        <p className="px-5 py-6 text-sm text-slate-muted">
          No subscription activity has been recorded yet.
        </p>
      ) : null}
    </div>
  );
}

export function SubscriptionAnalytics({
  summary,
  series,
  activity,
  isLoading,
  isActivityLoading,
  activityError,
  onRetryActivity,
  days,
  previousNewSubscribers,
}: {
  summary: SubscriptionSummary;
  series: AdminAnalyticsTimeSeries | null;
  activity: AdminSubscriptionActivity[] | null;
  isLoading: boolean;
  isActivityLoading: boolean;
  activityError: string;
  onRetryActivity: () => void;
  days: number;
  previousNewSubscribers: number;
}) {
  const growthRate =
    summary.activeGrowthRate === null
      ? "No baseline"
      : `${formatAnalyticsRate(summary.activeGrowthRate)} active growth`;
  const activeChange = `${summary.activeChange > 0 ? "+" : ""}${formatAnalyticsNumber(summary.activeChange)} active`;

  return (
    <section aria-labelledby="subscription-analytics-heading" className="mb-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="subscription-analytics-heading"
            className="text-lg font-semibold text-midnight"
          >
            Newsletter subscriptions
          </h2>
          <p className="mt-1 text-sm text-slate-muted">
            Subscriber records and lifecycle activity for the last {days} days.
          </p>
        </div>
        <Link
          href="/admin/subscriptions"
          className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold text-midnight hover:bg-mist focus-ring"
        >
          Manage subscribers
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          label="Subscriber records"
          value={formatAnalyticsNumber(summary.total)}
        >
          All statuses
        </SummaryCard>
        <SummaryCard
          label="Active or confirmed"
          value={formatAnalyticsNumber(summary.active)}
        >
          <span
            className={
              summary.activeChange > 0
                ? "text-success"
                : summary.activeChange < 0
                  ? "text-error"
                  : ""
            }
          >
            {activeChange}
          </span>
          {" • "}
          {growthRate}
        </SummaryCard>
        <SummaryCard
          label="New this period"
          value={formatAnalyticsNumber(summary.newInPeriod)}
        >
          {summary.newInPeriod - previousNewSubscribers > 0 ? "+" : ""}
          {formatAnalyticsNumber(summary.newInPeriod - previousNewSubscribers)}{" "}
          compared with the previous period
        </SummaryCard>
        <SummaryCard
          label="Unconfirmed"
          value={formatAnalyticsNumber(summary.pending)}
        >
          Awaiting email confirmation
        </SummaryCard>
        <SummaryCard
          label="Unsubscribed records"
          value={formatAnalyticsNumber(summary.unsubscribed)}
        >
          All-time unsubscribed records
        </SummaryCard>
        <SummaryCard
          label="Net subscriber growth"
          value={`${summary.netInPeriod > 0 ? "+" : ""}${formatAnalyticsNumber(summary.netInPeriod)}`}
        >
          New records minus unsubscribes this period
        </SummaryCard>
      </div>

      <p className="mt-3 text-xs text-slate-muted">
        Active growth compares active subscribers at the end of the period with
        those active at its start. Growth is unavailable when the starting
        baseline is zero.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <GrowthChart data={series} isLoading={isLoading} />
        <ActivityList
          activity={activity}
          isLoading={isActivityLoading}
          error={activityError}
          onRetry={onRetryActivity}
        />
      </div>
    </section>
  );
}
