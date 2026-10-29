import Link from "next/link";
import type {
  AdminAnalyticsRankingEntry,
  AdminAnalyticsRankingMetric,
  AdminAnalyticsTopContent,
} from "@/lib/admin-api";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAnalyticsDate,
  formatAnalyticsNumber,
  formatAnalyticsRate,
} from "./format";

export type TopContentMetric = Extract<
  AdminAnalyticsRankingMetric,
  "engagement" | "views" | "comments" | "likes" | "engagement_rate"
>;

type RankedItem = AdminAnalyticsRankingEntry & {
  contentType: "article" | "magazine";
};

const METRIC_OPTIONS: Array<{ value: TopContentMetric; label: string }> = [
  { value: "engagement", label: "Total engagement actions" },
  { value: "views", label: "Views" },
  { value: "comments", label: "Approved comments" },
  { value: "likes", label: "Likes" },
  { value: "engagement_rate", label: "Engagement rate" },
];

function mergeRankings(data: AdminAnalyticsTopContent | null): RankedItem[] {
  if (!data) return [];

  return [
    ...data.topArticles.map((item) => ({
      ...item,
      contentType: "article" as const,
    })),
    ...data.topMagazines.map((item) => ({
      ...item,
      contentType: "magazine" as const,
    })),
  ].sort(
    (left, right) =>
      right.score - left.score ||
      left.title.localeCompare(right.title) ||
      left.id.localeCompare(right.id),
  );
}

function RankingSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="mt-2 h-3 w-80 max-w-full" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

function TypeBadge({ contentType }: { contentType: "article" | "magazine" }) {
  return (
    <span className="rounded border border-line px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-slate-muted">
      {contentType}
    </span>
  );
}

function isSelectedMetric(
  metric: TopContentMetric,
  column: TopContentMetric,
): boolean {
  return metric === column;
}

export function TopContentRanking({
  data,
  days,
  metric,
  onMetricChange,
  isLoading,
  error,
  onRetry,
}: {
  data: AdminAnalyticsTopContent | null;
  days: number;
  metric: TopContentMetric;
  onMetricChange: (metric: TopContentMetric) => void;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  const metricLabel =
    METRIC_OPTIONS.find((option) => option.value === metric)?.label ??
    "Total engagement actions";
  const currentData =
    data?.meta.metric === metric && data.meta.period.days === days ? data : null;
  const items = currentData ? mergeRankings(currentData).slice(0, 20) : [];
  const selectedColumnClass = "bg-gold-light/70 font-semibold text-midnight";

  return (
    <section aria-labelledby="top-content-heading" className="mt-6">
      <div className="rounded-xl border border-line bg-white shadow-card">
        <div className="flex flex-col gap-4 border-b border-line px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="top-content-heading"
              className="font-editorial text-xl font-semibold text-midnight"
            >
              Top 20 content
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-muted">
              Published articles and magazines ranked by {metricLabel.toLowerCase()}{" "}
              for the selected period. The selected metric changes the actual
              ranking.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="top-content-ranking-metric"
              className="text-xs font-semibold uppercase tracking-wide text-slate-muted"
            >
              Rank by
            </label>
            <select
              id="top-content-ranking-metric"
              value={metric}
              onChange={(event) =>
                onMetricChange(event.target.value as TopContentMetric)
              }
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
            >
              {METRIC_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-5">
          {error ? (
            <div role="alert">
              <Notice title="Top content could not be loaded" tone="error">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="btn-transition mt-3 rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-midnight hover:bg-mist focus-ring"
                >
                  Try again
                </button>
              </Notice>
            </div>
          ) : null}

          {!currentData && !error ? <RankingSkeleton /> : null}

          {currentData ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-muted">
                  Showing {formatAnalyticsNumber(items.length)} published{" "}
                  {items.length === 1 ? "item" : "items"} ranked by{" "}
                  {metricLabel.toLowerCase()}.
                </p>
                {isLoading ? (
                  <span className="text-xs text-slate-muted" role="status">
                    Updating…
                  </span>
                ) : null}
              </div>

              {items.length > 0 ? (
                <div
                  className="mt-4 overflow-x-auto rounded-lg border border-line focus-ring"
                  tabIndex={0}
                  aria-label="Top 20 content ranking table"
                >
                  <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
                    <thead className="bg-mist">
                      <tr className="border-b border-line text-xs uppercase tracking-wide text-slate-muted">
                        <th scope="col" className="px-3 py-3 font-semibold">
                          Rank
                        </th>
                        <th scope="col" className="px-3 py-3 font-semibold">
                          Title
                        </th>
                        <th scope="col" className="px-3 py-3 font-semibold">
                          Type
                        </th>
                        <th scope="col" className="px-3 py-3 font-semibold">
                          Category
                        </th>
                        <th scope="col" className="px-3 py-3 font-semibold">
                          Published
                        </th>
                        <th
                          scope="col"
                          className={`px-3 py-3 text-right font-semibold ${
                            isSelectedMetric(metric, "views")
                              ? selectedColumnClass
                              : ""
                          }`}
                        >
                          Views
                        </th>
                        <th
                          scope="col"
                          className={`px-3 py-3 text-right font-semibold ${
                            isSelectedMetric(metric, "likes")
                              ? selectedColumnClass
                              : ""
                          }`}
                        >
                          Likes
                        </th>
                        <th
                          scope="col"
                          className={`px-3 py-3 text-right font-semibold ${
                            isSelectedMetric(metric, "comments")
                              ? selectedColumnClass
                              : ""
                          }`}
                        >
                          Comments
                        </th>
                        <th scope="col" className="px-3 py-3 text-right font-semibold">
                          Shares
                        </th>
                        <th
                          scope="col"
                          className={`px-3 py-3 text-right font-semibold ${
                            isSelectedMetric(metric, "engagement")
                              ? selectedColumnClass
                              : ""
                          }`}
                        >
                          Engagement
                        </th>
                        <th
                          scope="col"
                          className={`px-3 py-3 text-right font-semibold ${
                            isSelectedMetric(metric, "engagement_rate")
                              ? selectedColumnClass
                              : ""
                          }`}
                        >
                          Rate
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {items.map((item, index) => (
                        <tr key={`${item.contentType}-${item.id}`} className="hover:bg-mist/60">
                          <td className="px-3 py-3 tabular-nums text-slate-muted">
                            {index + 1}
                          </td>
                          <th scope="row" className="max-w-xs px-3 py-3 font-medium text-midnight">
                            <Link
                              href={`/admin/analytics/${item.contentType}/${item.id}?days=${days}`}
                              className="underline-offset-4 hover:underline focus-ring"
                            >
                              {item.title || "(Untitled)"}
                            </Link>
                            {item.issueNumber ? (
                              <span className="ml-2 text-xs font-normal text-slate-muted">
                                Issue {item.issueNumber}
                              </span>
                            ) : null}
                          </th>
                          <td className="px-3 py-3">
                            <TypeBadge contentType={item.contentType} />
                          </td>
                          <td className="px-3 py-3 text-charcoal">
                            {item.category?.name ?? "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-muted">
                            {formatAnalyticsDate(item.publishedAt)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(item.views)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(item.likes)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(item.comments)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(item.shares)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(item.engagementActions)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsRate(item.engagementRate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
                  No published content has {metricLabel.toLowerCase()} in this
                  period.
                </p>
              )}
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
