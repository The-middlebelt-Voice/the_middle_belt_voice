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
        "group flex flex-col rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-md",
        featured ? "lg:flex-row" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Featured image */}
      {article.featuredMedia && article.featuredMedia.kind === "image" ? (
        <div
          className={[
            "overflow-hidden rounded-t-2xl bg-mist",
            featured
              ? "lg:w-[44%] lg:shrink-0 lg:rounded-l-2xl lg:rounded-tr-none"
              : "aspect-[16/9]",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/placeholder`}
            alt=""
            width={article.featuredMedia.width ?? 800}
            height={article.featuredMedia.height ?? 450}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : null}

      {/* Content */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-2">
          {article.category ? (
            <Link
              href={`/categories/${article.category.slug}`}
              className="text-[0.68rem] font-semibold uppercase tracking-widest text-gold-ink hover:text-gold focus-visible:rounded-sm"
              onClick={(e) => e.stopPropagation()}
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
              <span className="rounded bg-midnight/5 px-1.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-widest text-slate-muted">
                {formatLabel(article.format)}
              </span>
            </>
          ) : null}
        </div>

        {/* Title */}
        <h3
          className={[
            "mt-3 font-editorial font-semibold leading-tight text-midnight",
            featured
              ? "text-2xl sm:text-3xl"
              : "text-xl",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <Link
            href={`/news/${article.slug}`}
            className="stretched-link hover:text-midnight-soft"
          >
            {article.title}
          </Link>
        </h3>

        {/* Excerpt */}
        {article.excerpt ? (
          <p
            className={[
              "mt-3 text-pretty leading-relaxed text-slate-muted",
              featured ? "text-base line-clamp-3" : "text-sm line-clamp-2",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {article.excerpt}
          </p>
        ) : null}

        {/* Footer */}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4">
          {article.byline ? (
            <span className="text-xs text-slate-muted">{article.byline}</span>
          ) : null}
          {publishedDate ? (
            <>
              {article.byline ? (
                <span className="text-line" aria-hidden="true">
                  ·
                </span>
              ) : null}
              <time
                dateTime={article.publishedAt ?? undefined}
                className="text-xs text-slate-muted"
              >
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
        "flex animate-pulse flex-col rounded-2xl border border-line bg-white shadow-card",
        featured ? "lg:flex-row" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Image placeholder */}
      <div
        className={[
          "bg-mist",
          featured
            ? "lg:w-[44%] lg:shrink-0 lg:rounded-l-2xl aspect-auto min-h-48"
            : "aspect-[16/9] rounded-t-2xl",
        ]
          .filter(Boolean)
          .join(" ")}
      />

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="h-3 w-20 rounded-full bg-line" />
        <div className="h-6 w-4/5 rounded bg-line" />
        <div className="h-4 w-full rounded bg-line" />
        <div className="h-4 w-3/5 rounded bg-line" />
        <div className="mt-auto h-3 w-28 rounded-full bg-line pt-4" />
      </div>
    </div>
  );
}
