import Link from "next/link";
import {
  formatLabel,
  formatPublishedDate,
  isLabelledFormat,
  type PublicArticle,
} from "@/lib/api";

interface ArticleCardProps {
  article: PublicArticle;
  /** Render at a larger size for featured placement. */
  featured?: boolean;
}

/**
 * Article card with hover animations matching animation skill §10:
 * - Image: scale(1.025) at 220ms ease
 * - Title: color transition at 160ms ease
 * - Card: border/shadow at 220ms standard easing
 * - No layout shifts — scale contained inside overflow:hidden wrapper
 */
export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const hasLabel = isLabelledFormat(article.format);
  const publishedDate = article.publishedAt
    ? formatPublishedDate(article.publishedAt)
    : null;
  // Articles without an image render text only — no image element, empty box
  // or placeholder — so the card collapses cleanly.
  const hasImage =
    article.featuredMedia?.kind === "image" &&
    Boolean(article.featuredMedia.publicUrl);

  return (
    <article
      className={[
        "article-card card-hover group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card",
        "hover:border-midnight/15 hover:shadow-card-hover",
        featured ? "lg:flex-row" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Featured image — scale contained inside overflow:hidden */}
      {hasImage ? (
        <div
          className={[
            "overflow-hidden bg-mist",
            featured
              ? "lg:w-[44%] lg:shrink-0 lg:rounded-l-xl"
              : "aspect-[16/9] rounded-t-xl",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.featuredMedia!.publicUrl ?? ""}
            alt=""
            width={article.featuredMedia!.width ?? 800}
            height={article.featuredMedia!.height ?? 450}
            className="article-card-image h-full w-full object-cover object-top md:object-center motion-reduce:transform-none"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : null}

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category + format */}
        <div className="flex flex-wrap items-center gap-2">
          {article.category ? (
            <Link
              href={`/categories/${article.category.slug}`}
              className="relative z-10 text-[0.65rem] font-semibold uppercase tracking-widest text-accent nav-link-transition hover:text-accent-dark focus-ring"
            >
              {article.category.name}
            </Link>
          ) : null}
          {hasLabel ? (
            <>
              {article.category ? (
                <span className="text-line" aria-hidden="true">·</span>
              ) : null}
              <span className="rounded-sm bg-midnight/6 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
                {formatLabel(article.format)}
              </span>
            </>
          ) : null}
        </div>

        {/* Title — color transition 160ms per spec */}
        <h3
          className={[
            "article-card-title mt-2.5 font-editorial font-semibold leading-tight text-midnight motion-reduce:transition-none",
            featured ? "text-2xl sm:text-3xl" : "text-lg",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <Link href={`/news/${article.slug}`} className="stretched-link focus-ring">
            {article.title}
          </Link>
        </h3>

        {/* Excerpt */}
        {article.excerpt ? (
          <p
            className={[
              "mt-2 text-pretty leading-relaxed text-slate-muted",
              featured ? "text-base line-clamp-3" : "text-sm line-clamp-2",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {article.excerpt}
          </p>
        ) : null}

        {/* Footer metadata */}
        <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-4 text-xs text-slate-muted">
          {article.byline ? (
            <span className="font-medium text-charcoal">{article.byline}</span>
          ) : null}
          {publishedDate ? (
            <>
              {article.byline ? (
                <span className="text-line" aria-hidden="true">·</span>
              ) : null}
              <time dateTime={article.publishedAt ?? undefined}>
                {publishedDate}
              </time>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** Skeleton with shimmer per §19 — matches card dimensions */
export function ArticleCardSkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={[
        "flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card",
        featured ? "lg:flex-row" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={[
          "skeleton-shimmer",
          featured
            ? "lg:w-[44%] lg:shrink-0 min-h-48"
            : "aspect-[16/9] rounded-t-xl",
        ]
          .filter(Boolean)
          .join(" ")}
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="h-2.5 w-16 rounded-full skeleton-shimmer" />
        <div className="h-5 w-4/5 rounded skeleton-shimmer" />
        <div className="h-4 w-full rounded skeleton-shimmer" />
        <div className="h-4 w-3/5 rounded skeleton-shimmer" />
        <div className="mt-auto h-2.5 w-24 rounded-full skeleton-shimmer" />
      </div>
    </div>
  );
}
