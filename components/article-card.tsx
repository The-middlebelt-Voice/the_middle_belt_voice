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

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const hasLabel = isLabelledFormat(article.format);
  const publishedDate = article.publishedAt
    ? formatPublishedDate(article.publishedAt)
    : null;

  return (
    <article
      className={[
        "group relative flex flex-col overflow-hidden rounded-xl border border-line bg-white",
        "shadow-card transition-all duration-220",
        "hover:shadow-card-hover hover:border-midnight/12",
        featured ? "lg:flex-row" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Featured image */}
      {article.featuredMedia && article.featuredMedia.kind === "image" ? (
        <div
          className={[
            "overflow-hidden bg-mist",
            featured
              ? "lg:w-[44%] lg:shrink-0 lg:rounded-l-xl"
              : "aspect-[16/9] rounded-t-xl",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.featuredMedia.publicUrl ?? "/api/placeholder"}
            alt=""
            aria-hidden="true"
            width={article.featuredMedia.width ?? 800}
            height={article.featuredMedia.height ?? 450}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        /* Colour band placeholder when no image */
        <div
          className={[
            "shrink-0 bg-gradient-to-br from-midnight to-midnight-muted",
            featured
              ? "hidden lg:block lg:w-[44%]"
              : "hidden",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-hidden="true"
        />
      )}

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-2">
          {article.category ? (
            <Link
              href={`/categories/${article.category.slug}`}
              className="relative z-10 text-[0.65rem] font-semibold uppercase tracking-widest text-accent transition-colors duration-150 hover:text-accent-dark focus-visible:rounded"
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
        <h3
          className={[
            "mt-2.5 font-editorial font-semibold leading-tight text-midnight transition-colors duration-150 group-hover:text-midnight-soft",
            featured ? "text-2xl sm:text-3xl" : "text-lg",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <Link
            href={`/news/${article.slug}`}
            className="stretched-link focus-ring"
          >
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

        {/* Footer */}
        <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-4 text-xs text-slate-muted">
          {article.byline ? (
            <span className="font-medium text-charcoal">{article.byline}</span>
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
      </div>
    </article>
  );
}

/** Skeleton placeholder for article card loading states. */
export function ArticleCardSkeleton({
  featured = false,
}: {
  featured?: boolean;
}) {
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
      {/* Image placeholder */}
      <div
        className={[
          "skeleton-shimmer",
          featured
            ? "lg:w-[44%] lg:shrink-0 aspect-auto min-h-48"
            : "aspect-[16/9] rounded-t-xl",
        ]
          .filter(Boolean)
          .join(" ")}
      />

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="h-2.5 w-16 rounded-full bg-line" />
        <div className="h-5 w-4/5 rounded bg-line" />
        <div className="h-4 w-full rounded bg-line" />
        <div className="h-4 w-3/5 rounded bg-line" />
        <div className="mt-auto h-2.5 w-24 rounded-full bg-line pt-4" />
      </div>
    </div>
  );
}
