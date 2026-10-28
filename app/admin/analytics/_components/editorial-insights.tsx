import Link from "next/link";
import type {
  AdminAnalyticsRankingEntry,
  AdminAnalyticsRecentContent,
  AdminAnalyticsRecentContentItem,
  AdminAnalyticsTopContent,
} from "@/lib/admin-api";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAnalyticsDate,
  formatAnalyticsNumber,
  formatAnalyticsRate,
} from "./format";

type RankedItem = AdminAnalyticsRankingEntry & {
  contentType: "article" | "magazine";
};

function mergeRankings(
  data: AdminAnalyticsTopContent | null,
): RankedItem[] {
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
      right.score - left.score || left.title.localeCompare(right.title),
  );
}

function DetailLink({
  contentType,
  id,
  days,
  children,
}: {
  contentType: "article" | "magazine";
  id: string;
  days: number;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={`/admin/analytics/${contentType}/${id}?days=${days}`}
      className="underline-offset-4 hover:underline focus-ring"
    >
      {children}
    </Link>
  );
}

function InsightSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <Skeleton className="h-4 w-36" />
      <div className="mt-5 space-y-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="h-3 w-full max-w-64" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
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

function RecentItem({
  item,
  days,
}: {
  item: AdminAnalyticsRecentContentItem;
  days: number;
}) {
  return (
    <li className="px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge contentType={item.contentType} />
            <span className="text-xs text-slate-muted">
              {formatAnalyticsDate(item.publishedAt)}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-medium leading-snug text-midnight">
            <DetailLink
              contentType={item.contentType}
              id={item.id}
              days={days}
            >
              {item.title || "(Untitled)"}
            </DetailLink>
          </p>
          {item.category ? (
            <p className="mt-1 text-xs text-slate-muted">
              {item.category.name}
            </p>
          ) : item.issueNumber ? (
            <p className="mt-1 text-xs text-slate-muted">
              Issue {item.issueNumber}
            </p>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-midnight">
            {formatAnalyticsNumber(item.views)}
          </p>
          <p className="text-[0.65rem] uppercase tracking-wide text-slate-muted">
            views
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-muted">
        {formatAnalyticsNumber(item.engagementActions)} engagement actions ·{" "}
        {formatAnalyticsRate(item.engagementRate)} rate
      </p>
    </li>
  );
}

export function EditorialInsights({
  mostCommented,
  recent,
  days,
  isLoading,
}: {
  mostCommented: AdminAnalyticsTopContent | null;
  recent: AdminAnalyticsRecentContent | null;
  days: number;
  isLoading: boolean;
}) {
  const commented = mergeRankings(mostCommented).slice(0, 5);
  const recentItems = recent?.items ?? [];

  return (
    <section aria-labelledby="editorial-insights-heading" className="mt-6">
      <div className="mb-4">
        <h2
          id="editorial-insights-heading"
          className="font-editorial text-xl font-semibold text-midnight"
        >
          Editorial insights
        </h2>
        <p className="mt-1 text-sm text-slate-muted">
          Reader response and recent publication performance for the selected
          period.
        </p>
      </div>

      {!recent && !mostCommented && isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <InsightSkeleton />
          <InsightSkeleton />
        </div>
      ) : null}

      {recent || mostCommented ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-midnight">
                  Most commented
                </h3>
                <p className="mt-0.5 text-xs text-slate-muted">
                  Approved comments in this period
                </p>
              </div>
              {isLoading ? (
                <span className="text-xs text-slate-muted" role="status">
                  Updating…
                </span>
              ) : null}
            </div>
            {commented.length > 0 ? (
              <ol className="divide-y divide-line">
                {commented.map((item, index) => (
                  <li
                    key={`${item.contentType}-${item.id}`}
                    className="flex items-center gap-3 px-5 py-3"
                  >
                    <span className="w-5 shrink-0 text-xs tabular-nums text-slate-muted">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <TypeBadge contentType={item.contentType} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-midnight">
                        <DetailLink
                          contentType={item.contentType}
                          id={item.id}
                          days={days}
                        >
                          {item.title || "(Untitled)"}
                        </DetailLink>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums text-midnight">
                        {formatAnalyticsNumber(item.comments)}
                      </p>
                      <p className="text-[0.65rem] uppercase tracking-wide text-slate-muted">
                        comments
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-muted">
                No approved comments were recorded for published content in
                this period.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-midnight">
                  Recently published
                </h3>
                <p className="mt-0.5 text-xs text-slate-muted">
                  Content published in this period, newest first
                </p>
              </div>
              {isLoading ? (
                <span className="text-xs text-slate-muted" role="status">
                  Updating…
                </span>
              ) : null}
            </div>
            {recentItems.length > 0 ? (
              <ul className="divide-y divide-line">
                {recentItems.map((item) => (
                  <RecentItem
                    key={`${item.contentType}-${item.id}`}
                    item={item}
                    days={days}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-slate-muted">
                No published content was added during this period.
              </p>
            )}
          </div>
        </div>
      ) : null}

      <div className="mt-4 rounded-xl border border-line bg-mist px-5 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
          Underperforming content
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-muted">
          This dashboard does not label content as underperforming. A
          defensible comparison requires age-normalized performance baselines,
          and newly published content has not had the same exposure as older
          content.
        </p>
      </div>
    </section>
  );
}
