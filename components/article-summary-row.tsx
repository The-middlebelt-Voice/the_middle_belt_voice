import Link from "next/link";
import {
  formatLabel,
  formatPublishedDate,
  isLabelledFormat,
  type PublicArticle,
} from "@/lib/api";

interface ArticleSummaryRowProps {
  article: PublicArticle;
}

/**
 * Full-width horizontal article summary.
 *
 * Desktop: image on the left, content on the right, side by side.
 * Mobile: image stacked above the content.
 *
 * Each row uses the full available content width and is separated from the
 * next by a bottom border.
 */
export function ArticleSummaryRow({ article }: ArticleSummaryRowProps) {
  const hasLabel = isLabelledFormat(article.format);
  const publishedDate = article.publishedAt
    ? formatPublishedDate(article.publishedAt)
    : null;
  const hasImage =
    article.featuredMedia && article.featuredMedia.kind === "image";

  return (
    <article className="article-card card-hover group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card sm:flex-row">
      {/* Image — left on desktop, top on mobile */}
      {hasImage ? (
        <Link
          href={`/news/${article.slug}`}
          className="block overflow-hidden bg-mist sm:w-[280px] sm:shrink-0 lg:w-[320px]"
          aria-label={article.title}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.featuredMedia!.publicUrl ?? "/api/placeholder"}
            alt={article.title}
            width={article.featuredMedia!.width ?? 800}
            height={article.featuredMedia!.height ?? 450}
            className="article-card-image h-48 w-full object-cover sm:h-full sm:min-h-[200px] motion-reduce:transform-none"
            loading="lazy"
            decoding="async"
          />
        </Link>
      ) : (
        <div className="flex items-center justify-center bg-mist sm:w-[280px] sm:shrink-0 lg:w-[320px]">
          <div
            className="flex h-48 w-full items-center justify-center sm:h-full sm:min-h-[200px]"
            aria-hidden="true"
          >
            <span className="text-xs font-medium uppercase tracking-widest text-slate-light">
              No image
            </span>
          </div>
        </div>
      )}

      {/* Content — right side on desktop, below image on mobile */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Category + format label */}
        <div className="flex flex-wrap items-center gap-2">
          {article.category ? (
            <Link
              href={`/categories/${article.category.slug}`}
              className="text-[0.65rem] font-semibold uppercase tracking-widest text-accent nav-link-transition hover:text-accent-dark focus-ring"
            >
              {article.category.name}
            </Link>
          ) : null}
          {hasLabel ? (
            <>
              {article.category ? (
                <span className="text-line" aria-hidden="true">
                  ·
                </span>
              ) : null}
              <span className="rounded-sm bg-midnight/6 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
                {formatLabel(article.format)}
              </span>
            </>
          ) : null}
        </div>

        {/* Title */}
        <h3 className="article-card-title mt-2.5 font-editorial text-xl font-semibold leading-tight text-midnight sm:text-2xl motion-reduce:transition-none">
          <Link
            href={`/news/${article.slug}`}
            className="focus-ring hover:text-midnight-soft"
          >
            {article.title}
          </Link>
        </h3>

        {/* Excerpt */}
        {article.excerpt ? (
          <p className="mt-2 line-clamp-3 text-pretty leading-relaxed text-slate-muted">
            {article.excerpt}
          </p>
        ) : null}

        {/* Metadata */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-muted">
          {article.byline ? (
            <span className="font-medium text-charcoal">
              {article.byline}
            </span>
          ) : null}
          {publishedDate ? (
            <>
              {article.byline ? (
                <span className="text-line" aria-hidden="true">
                  ·
                </span>
              ) : null}
              <time dateTime={article.publishedAt ?? undefined}>
                {publishedDate}
              </time>
            </>
          ) : null}
        </div>

        {/* View Post Details link */}
        <div className="mt-auto pt-4">
          <Link
            href={`/news/${article.slug}`}
            className="btn-transition inline-flex items-center gap-1.5 rounded-full border border-midnight/15 bg-white px-4 py-2 text-xs font-semibold text-midnight hover:border-midnight/30 hover:bg-mist focus-ring"
          >
            View Post Details
            <span aria-hidden="true" className="text-slate-muted">
              &rarr;
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Skeleton matching the horizontal row layout */
export function ArticleSummaryRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card sm:flex-row"
    >
      <div className="skeleton-shimmer h-48 sm:h-auto sm:min-h-[200px] sm:w-[280px] sm:shrink-0 lg:w-[320px]" />
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="h-2.5 w-16 rounded-full skeleton-shimmer" />
        <div className="h-6 w-4/5 rounded skeleton-shimmer" />
        <div className="h-4 w-full rounded skeleton-shimmer" />
        <div className="h-4 w-3/5 rounded skeleton-shimmer" />
        <div className="mt-auto h-8 w-32 rounded-full skeleton-shimmer" />
      </div>
    </div>
  );
}
