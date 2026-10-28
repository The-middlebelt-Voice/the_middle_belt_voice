import type { AdminAnalyticsTimeSeries } from "@/lib/admin-api";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAnalyticsNumber } from "./format";

function formatBucketLabel(
  value: string,
  granularity: AdminAnalyticsTimeSeries["period"]["granularity"],
): string {
  const date = new Date(`${value}T00:00:00Z`);

  if (granularity === "month") {
    return date.toLocaleDateString("en-NG", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  return date.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function shouldShowLabel(index: number, total: number): boolean {
  if (total <= 8) return true;
  if (index === 0 || index === total - 1) return true;
  return index % Math.ceil(total / 6) === 0;
}

function ChartSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: 2 }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-line bg-white p-5 shadow-card"
        >
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-64 max-w-full" />
          <Skeleton className="mt-6 h-44 w-full" />
        </div>
      ))}
    </div>
  );
}

export function TrendCharts({
  data,
  isLoading,
}: {
  data: AdminAnalyticsTimeSeries | null;
  isLoading: boolean;
}) {
  if (!data) {
    return isLoading ? <ChartSkeleton /> : null;
  }

  const hasViews = data.views.some((point) => point.count > 0);
  const hasEngagement = data.engagement.some((point) => point.total > 0);
  const maxViews = Math.max(...data.views.map((point) => point.count), 1);
  const maxEngagement = Math.max(
    ...data.engagement.map((point) => point.total),
    1,
  );
  const granularity = data.period.granularity;
  const totalViews = data.views.reduce((sum, point) => sum + point.count, 0);
  const totalEngagement = data.engagement.reduce(
    (sum, point) => sum + point.total,
    0,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section
        aria-labelledby="views-over-time-heading"
        className="rounded-xl border border-line bg-white p-5 shadow-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="views-over-time-heading"
              className="text-sm font-semibold text-midnight"
            >
              Views over time
            </h2>
            <p className="mt-1 text-xs text-slate-muted">
              {formatAnalyticsNumber(totalViews)} page views in the selected
              period.
            </p>
          </div>
          {isLoading ? (
            <span className="text-xs text-slate-muted" role="status">
              Updating…
            </span>
          ) : null}
        </div>

        {hasViews ? (
          <div
            className="mt-6 flex h-44 items-end gap-1"
            role="img"
            aria-label={`Bar chart of page views by ${granularity}`}
          >
            {data.views.map((point, index) => (
              <div
                key={point.date}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div
                  className="w-full rounded-t bg-midnight/80"
                  style={{
                    height: `${Math.max((point.count / maxViews) * 100, point.count > 0 ? 4 : 0)}%`,
                  }}
                  title={`${formatAnalyticsNumber(point.count)} views for ${formatBucketLabel(point.date, granularity)}`}
                />
                <span className="min-h-3 whitespace-nowrap text-[10px] text-slate-muted">
                  {shouldShowLabel(index, data.views.length)
                    ? formatBucketLabel(point.date, granularity)
                    : ""}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
            No page views were recorded in this period.
          </p>
        )}
      </section>

      <section
        aria-labelledby="engagement-over-time-heading"
        className="rounded-xl border border-line bg-white p-5 shadow-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="engagement-over-time-heading"
              className="text-sm font-semibold text-midnight"
            >
              Engagement over time
            </h2>
            <p className="mt-1 text-xs text-slate-muted">
              {formatAnalyticsNumber(totalEngagement)} eligible engagement
              actions, separate from page views.
            </p>
          </div>
          {isLoading ? (
            <span className="text-xs text-slate-muted" role="status">
              Updating…
            </span>
          ) : null}
        </div>

        {hasEngagement ? (
          <>
            <div
              className="mt-6 flex h-44 items-end gap-1"
              role="img"
              aria-label={`Stacked bar chart of likes, approved comments, and shares by ${granularity}`}
            >
              {data.engagement.map((point, index) => {
                const height =
                  point.total > 0
                    ? Math.max((point.total / maxEngagement) * 100, 4)
                    : 0;

                return (
                  <div
                    key={point.date}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      className="w-full overflow-hidden rounded-t"
                      style={{ height: `${height}%` }}
                      title={`${formatAnalyticsNumber(point.likes)} likes, ${formatAnalyticsNumber(point.comments)} approved comments, ${formatAnalyticsNumber(point.shares)} shares for ${formatBucketLabel(point.date, granularity)}`}
                    >
                      {point.total > 0 ? (
                        <div className="flex h-full flex-col-reverse">
                          <div
                            className="bg-midnight"
                            style={{ height: `${(point.likes / point.total) * 100}%` }}
                          />
                          <div
                            className="bg-gold"
                            style={{ height: `${(point.comments / point.total) * 100}%` }}
                          />
                          <div
                            className="bg-slate-light"
                            style={{ height: `${(point.shares / point.total) * 100}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                    <span className="min-h-3 whitespace-nowrap text-[10px] text-slate-muted">
                      {shouldShowLabel(index, data.engagement.length)
                        ? formatBucketLabel(point.date, granularity)
                        : ""}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-midnight" />
                Likes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-gold" />
                Approved comments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-slate-light" />
                Shares
              </span>
            </div>
          </>
        ) : (
          <p className="mt-6 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
            No likes, approved comments, or shares were recorded in this
            period.
          </p>
        )}
      </section>
    </div>
  );
}
