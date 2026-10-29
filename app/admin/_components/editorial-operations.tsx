"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminDashboardOperations } from "@/lib/admin-api";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return dateTimeFormatter.format(date);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

function OperationSkeleton() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading editorial operations…</span>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-line bg-white p-5 shadow-card"
        >
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-4 h-8 w-16" />
          <Skeleton className="mt-3 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

function OperationCard({
  label,
  value,
  description,
  href,
  linkLabel,
  tone = "default",
  children,
}: {
  label: string;
  value: string;
  description: string;
  href: string;
  linkLabel: string;
  tone?: "default" | "attention";
  children?: ReactNode;
}) {
  return (
    <div
      className={[
        "flex flex-col rounded-xl border bg-white p-5 shadow-card",
        tone === "attention" ? "border-warning/30" : "border-line",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
          {label}
        </p>
        {tone === "attention" ? (
          <span className="rounded border border-warning/30 bg-warning-soft/40 px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-warning">
            Review
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-editorial text-3xl font-semibold tabular-nums text-midnight">
        {value}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-muted">
        {description}
      </p>
      {children ? <div className="mt-3 border-t border-line pt-3">{children}</div> : null}
      <Link
        href={href}
        className="mt-auto inline-flex pt-4 text-xs font-semibold text-midnight underline decoration-line underline-offset-4 hover:decoration-midnight focus-ring"
      >
        {linkLabel} &rarr;
      </Link>
    </div>
  );
}

export function EditorialOperations({
  operations,
  isLoading,
  error,
  onRetry,
}: {
  operations: AdminDashboardOperations | null;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  const hasSections = Boolean(
    operations &&
      (operations.drafts ||
        operations.scheduled ||
        operations.comments ||
        operations.media),
  );

  return (
    <section aria-labelledby="operations-heading" className="mt-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="operations-heading"
            className="font-editorial text-xl font-semibold text-midnight"
          >
            Editorial operations
          </h2>
          <p className="mt-1 text-sm text-slate-muted">
            The current publishing, moderation, and media tasks that need
            attention.
          </p>
        </div>
        {isLoading && operations ? (
          <span className="text-xs text-slate-muted" role="status">
            Updating…
          </span>
        ) : null}
      </div>

      {error ? (
        <div role="alert">
          <Notice title="Editorial operations could not be loaded" tone="error">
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

      {!operations && !error ? <OperationSkeleton /> : null}

      {operations && !hasSections ? (
        <Notice title="No operational sections available" tone="info">
          <p>
            Your current role does not have access to the editorial, comment,
            or media queues shown on this dashboard.
          </p>
        </Notice>
      ) : null}

      {operations && hasSections ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {operations.drafts ? (
            <OperationCard
              label="Drafts awaiting publication"
              value={formatNumber(operations.drafts.total)}
              description={[
                `${formatNumber(operations.drafts.articles)} draft ${
                  operations.drafts.articles === 1 ? "article" : "articles"
                }`,
                `${formatNumber(
                  operations.drafts.articlesInReview,
                )} in review`,
                `${formatNumber(operations.drafts.magazines)} draft ${
                  operations.drafts.magazines === 1 ? "magazine" : "magazines"
                }`,
              ].join(" · ")}
              href={operations.drafts.href}
              linkLabel="Open editorial content"
            />
          ) : null}

          {operations.scheduled ? (
            <OperationCard
              label="Upcoming scheduled content"
              value={formatNumber(operations.scheduled.total)}
              description={
                operations.scheduled.nextScheduledAt
                  ? `Next publication ${formatDate(
                      operations.scheduled.nextScheduledAt,
                    )}.`
                  : "No articles are scheduled for future publication."
              }
              href={operations.scheduled.href}
              linkLabel="Manage publication schedule"
              tone={operations.scheduled.overdue > 0 ? "attention" : "default"}
            >
              {operations.scheduled.overdue > 0 ? (
                <p className="mb-2 text-xs font-semibold text-warning">
                  {formatNumber(operations.scheduled.overdue)} overdue{" "}
                  {operations.scheduled.overdue === 1
                    ? "article is"
                    : "articles are"}{" "}
                  still marked as scheduled.
                </p>
              ) : null}
              {operations.scheduled.items.length > 0 ? (
                <ul className="space-y-1.5">
                  {operations.scheduled.items.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="line-clamp-1 text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-ring"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </OperationCard>
          ) : null}

          {operations.comments ? (
            <OperationCard
              label="Comments pending moderation"
              value={formatNumber(operations.comments.pending)}
              description={
                operations.comments.pending === 0
                  ? "The moderation queue is clear."
                  : "Reader comments are waiting for a moderation decision."
              }
              href={operations.comments.href}
              linkLabel="Open moderation queue"
              tone={operations.comments.pending > 0 ? "attention" : "default"}
            />
          ) : null}

          {operations.media ? (
            <OperationCard
              label="Media issues"
              value={formatNumber(operations.media.total)}
              description={
                operations.media.total === 0
                  ? "No missing or invalid media was detected in published or scheduled content."
                  : "Published or scheduled content references missing, private, or incorrectly typed media."
              }
              href={operations.media.href}
              linkLabel="Open media management"
              tone={operations.media.total > 0 ? "attention" : "default"}
            >
              {operations.media.items.length > 0 ? (
                <ul className="space-y-2">
                  {operations.media.items.slice(0, 3).map((item) => (
                    <li key={`${item.contentType}-${item.id}`}>
                      <Link
                        href={item.href}
                        className="block text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-ring"
                      >
                        <span className="line-clamp-1">{item.title}</span>
                        <span className="mt-0.5 block font-normal text-slate-muted">
                          {item.issue}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </OperationCard>
          ) : null}
        </div>
      ) : null}

      {operations?.backgroundJobs && !operations.backgroundJobs.supported ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-muted">
          Background job health is unavailable:{" "}
          {operations.backgroundJobs.reason}
        </p>
      ) : null}
    </section>
  );
}
