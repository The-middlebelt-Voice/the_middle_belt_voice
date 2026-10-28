import Link from "next/link";
import type {
  AdminAnalyticsCategories,
  AdminAnalyticsCategory,
  AdminAnalyticsCategorySort,
} from "@/lib/admin-api";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAnalyticsNumber,
  formatAnalyticsRate,
} from "./format";

export type CategoryPerformanceMetric = Extract<
  AdminAnalyticsCategorySort,
  "views" | "engagement" | "comments" | "likes" | "shares"
>;

const METRIC_OPTIONS: Array<{
  value: CategoryPerformanceMetric;
  label: string;
  getValue: (category: AdminAnalyticsCategory) => number;
}> = [
  {
    value: "engagement",
    label: "Engagement actions",
    getValue: (category) => category.engagementActions,
  },
  {
    value: "views",
    label: "Views",
    getValue: (category) => category.views,
  },
  {
    value: "comments",
    label: "Approved comments",
    getValue: (category) => category.comments,
  },
  {
    value: "likes",
    label: "Likes",
    getValue: (category) => category.likes,
  },
  {
    value: "shares",
    label: "Shares",
    getValue: (category) => category.shares,
  },
];

function CategorySkeleton() {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-2 h-3 w-72 max-w-full" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index}>
            <div className="flex justify-between gap-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="mt-2 h-2 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function averageEngagement(category: AdminAnalyticsCategory): number | null {
  if (category.publishedArticles === 0) return null;
  return category.engagementActions / category.publishedArticles;
}

export function CategoryPerformance({
  data,
  days,
  metric,
  onMetricChange,
  isLoading,
  error,
  onRetry,
}: {
  data: AdminAnalyticsCategories | null;
  days: number;
  metric: CategoryPerformanceMetric;
  onMetricChange: (metric: CategoryPerformanceMetric) => void;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  const metricOption =
    METRIC_OPTIONS.find((option) => option.value === metric) ??
    METRIC_OPTIONS[0];
  const currentData =
    data?.meta.sort === metric && data.period.days === days ? data : null;
  const categories = currentData?.categories ?? [];
  const chartRows = categories.slice(0, 8);
  const maxValue = Math.max(
    ...chartRows.map((category) => metricOption.getValue(category)),
    0,
  );
  const hasChartActivity = maxValue > 0;
  const hiddenCategoryCount = currentData
    ? Math.max(currentData.meta.total - currentData.categories.length, 0)
    : 0;

  return (
    <section aria-labelledby="category-performance-heading" className="mt-6">
      <div className="rounded-xl border border-line bg-white shadow-card">
        <div className="flex flex-col gap-4 border-b border-line px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="category-performance-heading"
              className="font-editorial text-xl font-semibold text-midnight"
            >
              Category performance
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-muted">
              Category totals use the primary category assigned to each
              published article. Multi-category articles are counted once.
              Metrics cover the selected date range.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="category-ranking-metric"
              className="text-xs font-semibold uppercase tracking-wide text-slate-muted"
            >
              Rank by
            </label>
            <select
              id="category-ranking-metric"
              value={metric}
              onChange={(event) =>
                onMetricChange(event.target.value as CategoryPerformanceMetric)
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
              <Notice title="Category performance could not be loaded" tone="error">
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

          {!currentData && !error ? <CategorySkeleton /> : null}

          {currentData ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-midnight">
                  {metricOption.label} by category
                </h3>
                {isLoading ? (
                  <span className="text-xs text-slate-muted" role="status">
                    Updating…
                  </span>
                ) : null}
              </div>

              {hasChartActivity ? (
                <ul className="mt-4 space-y-3" aria-label={`${metricOption.label} by category chart`}>
                  {chartRows.map((category) => {
                    const value = metricOption.getValue(category);
                    const width =
                      value > 0
                        ? Math.max((value / maxValue) * 100, 2)
                        : 0;

                    return (
                      <li key={category.id}>
                        <div className="flex items-baseline justify-between gap-4">
                          <Link
                            href={`/categories/${category.slug}`}
                            className="truncate text-sm font-medium text-midnight underline-offset-4 hover:underline focus-ring"
                          >
                            {category.name}
                          </Link>
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-midnight">
                            {formatAnalyticsNumber(value)}
                          </span>
                        </div>
                        <div
                          className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full rounded-full bg-midnight"
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-4 rounded-lg border border-line bg-mist px-4 py-3 text-sm text-slate-muted">
                  No {metricOption.label.toLowerCase()} were recorded for
                  categories in this period.
                </p>
              )}

              {categories.length > 0 ? (
                <div
                  className="mt-6 overflow-x-auto rounded-lg border border-line focus-ring"
                  tabIndex={0}
                  aria-label="Category ranking table"
                >
                <table className="min-w-[960px] w-full border-collapse text-left text-sm">
                  <thead className="bg-mist">
                    <tr className="border-b border-line text-xs uppercase tracking-wide text-slate-muted">
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Category
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Published posts
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Views
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Likes
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Comments
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Shares
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Engagement
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Rate
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">
                        Avg. / post
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {categories.map((category) => {
                      const average = averageEngagement(category);

                      return (
                        <tr key={category.id} className="hover:bg-mist/60">
                          <th scope="row" className="px-4 py-3 font-medium text-midnight">
                            <Link
                              href={`/categories/${category.slug}`}
                              className="underline-offset-4 hover:underline focus-ring"
                            >
                              {category.name}
                            </Link>
                            {!category.isActive ? (
                              <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-slate-muted">
                                Inactive
                              </span>
                            ) : null}
                          </th>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.publishedArticles)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.views)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.likes)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.comments)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.shares)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsNumber(category.engagementActions)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {formatAnalyticsRate(category.engagementRate)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-charcoal">
                            {average === null
                              ? "—"
                              : new Intl.NumberFormat("en-NG", {
                                  maximumFractionDigits: 1,
                                }).format(average)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-muted">
                  No categories are available to rank.
                </p>
              )}

              {hiddenCategoryCount > 0 ? (
                <p className="mt-3 text-xs text-slate-muted">
                  Showing the first {formatAnalyticsNumber(categories.length)}{" "}
                  of {formatAnalyticsNumber(currentData.meta.total)} categories
                  ranked by {metricOption.label.toLowerCase()}.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
