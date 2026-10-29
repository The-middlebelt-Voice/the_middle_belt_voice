"use client";

import Link from "next/link";
import type {
  AdminDashboardActivityCategory,
  AdminDashboardActivityItem,
} from "@/lib/admin-api";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const categoryLabels: Record<AdminDashboardActivityCategory, string> = {
  content: "Content",
  comments: "Comments",
  subscriptions: "Subscriptions",
  messages: "Messages",
  administration: "Administration",
};

const categoryStyles: Record<AdminDashboardActivityCategory, string> = {
  content: "border-gold/30 bg-gold-light/50 text-gold-ink",
  comments: "border-midnight/10 bg-mist text-midnight",
  subscriptions: "border-success/20 bg-success-soft/30 text-success",
  messages: "border-warning/20 bg-warning-soft/30 text-warning",
  administration: "border-line bg-white text-slate-muted",
};

function formatActivityDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return dateTimeFormatter.format(date);
}

function actorLabel(item: AdminDashboardActivityItem): string {
  if (item.actor.kind === "system") {
    return "System";
  }

  if (item.actor.kind === "reader") {
    return `Reader · ${item.actor.displayName}`;
  }

  return item.actor.displayName;
}

function ActivitySkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading recent activity…</span>
      <div className="divide-y divide-line">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="px-5 py-4">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="mt-2 h-4 w-56 max-w-full" />
            <Skeleton className="mt-2 h-3 w-40 max-w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function RecentActivity({
  activity,
  isLoading,
  error,
  onRetry,
}: {
  activity: {
    items: AdminDashboardActivityItem[];
    meta: { limit: number; generatedAt: string };
  } | null;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  return (
    <section aria-labelledby="recent-activity-heading">
      <div className="rounded-xl border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2
              id="recent-activity-heading"
              className="font-editorial text-xl font-semibold text-midnight"
            >
              Recent activity
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-muted">
              Latest persisted editorial and administrative events.
            </p>
          </div>
          {activity ? (
            <span className="rounded border border-line bg-mist px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-slate-muted">
              Latest {activity.items.length}
            </span>
          ) : null}
        </div>

        {error ? (
          <div className="p-5" role="alert">
            <Notice title="Recent activity could not be loaded" tone="error">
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

        {!activity && !error ? <ActivitySkeleton /> : null}

        {activity && activity.items.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <div
              className="mx-auto grid size-10 place-items-center rounded-full border border-line bg-mist"
              aria-hidden="true"
            >
              <span className="size-2 rounded-full bg-gold" />
            </div>
            <p className="mt-3 text-sm font-semibold text-midnight">
              No recorded activity yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-muted">
              Publishing, moderation, subscription, and administrative events
              will appear here once they are recorded.
            </p>
          </div>
        ) : null}

        {activity && activity.items.length > 0 ? (
          <ol className="divide-y divide-line">
            {activity.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex gap-3 px-5 py-4 transition-colors hover:bg-mist/70 focus-ring"
                >
                  <span
                    className="mt-1.5 size-2 shrink-0 rounded-full bg-gold"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-midnight">
                        {item.title}
                      </span>
                      <span
                        className={[
                          "rounded border px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide",
                          categoryStyles[item.category],
                        ].join(" ")}
                      >
                        {categoryLabels[item.category]}
                      </span>
                    </span>
                    {item.description ? (
                      <span className="mt-1 block truncate text-sm text-charcoal">
                        {item.description}
                      </span>
                    ) : null}
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-muted">
                      <span>{actorLabel(item)}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={item.occurredAt}>
                        {formatActivityDate(item.occurredAt)}
                      </time>
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1 shrink-0 text-sm text-slate-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  >
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : null}

        {isLoading && activity ? (
          <p
            className="border-t border-line px-5 py-2 text-xs text-slate-muted"
            role="status"
          >
            Updating activity…
          </p>
        ) : null}
      </div>
    </section>
  );
}
