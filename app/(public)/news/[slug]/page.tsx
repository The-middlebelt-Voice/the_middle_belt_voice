import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  fetchArticleList,
  fetchPublishedArticleBySlug,
  formatLabel,
  formatPublishedDate,
  formatUpdatedDate,
  isLabelledFormat,
} from "@/lib/api";
import { ArticleCard } from "@/components/article-card";
import { ButtonLink } from "@/components/ui/button";
import { ReaderInteractions } from "./_reader-interactions";
import { ShareButton } from "./_share-button";
import { ViewTracker } from "./_view-tracker";

// export const dynamic = "force-dynamic";
// export const revalidate = 0;
import { siteConfig, siteUrl } from "@/lib/site";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchPublishedArticleBySlug(slug).catch(() => null);

  if (!article) {
    return { title: "Article not found" };
  }

  const title = article.seoTitle ?? article.title;
  const description =
    article.seoDescription ??
    article.excerpt ??
    `Read ${article.title} on ${siteConfig.name}.`;
  let canonical = article.canonicalUrl ?? `/news/${slug}`;
  let absoluteCanonical = article.canonicalUrl ?? (siteUrl ? `${siteUrl}/news/${slug}` : `/news/${slug}`);
  if (article.canonicalUrl) {
    const c = article.canonicalUrl.trim();
    if (c.startsWith("http://") || c.startsWith("https://")) {
      try {
        const cu = new URL(c);
        if (cu.hostname === "localhost" || cu.hostname === "127.0.0.1") {
          absoluteCanonical = siteUrl ? `${siteUrl}/news/${slug}` : absoluteCanonical;
        } else {
          absoluteCanonical = c;
          canonical = c;
        }
      } catch {
        absoluteCanonical = siteUrl ? `${siteUrl}/news/${slug}` : absoluteCanonical;
      }
    } else if (siteUrl && !c.startsWith("http")) {
      canonical = c.startsWith("/") ? c : `/${c}`;
      absoluteCanonical = `${siteUrl}${canonical}`;
    }
  } else if (siteUrl) {
    absoluteCanonical = `${siteUrl}/news/${slug}`;
    canonical = `/news/${slug}`;
  }

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "en_NG",
      siteName: siteConfig.name,
      title,
      description,
      url: absoluteCanonical,
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
      section: article.category?.name,
      tags: article.tags.map((t) => t.name),
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;

  const article = await fetchPublishedArticleBySlug(slug).catch(() => null);

  if (!article) {
    notFound();
  }

  const relatedResult = article.category
    ? await fetchArticleList({
        category: article.category.slug,
        limit: 4,
      }).catch(() => null)
    : null;

  const publishedDate = article.publishedAt
    ? formatPublishedDate(article.publishedAt)
    : null;

  const updatedDate =
    article.updatedAt !== article.publishedAt
      ? formatUpdatedDate(article.updatedAt)
      : null;

  const hasLabel = isLabelledFormat(article.format);
  let articleUrl = siteUrl ? `${siteUrl}/news/${slug}` : `/news/${slug}`;
  if (typeof articleUrl === "string") {
    try {
      const u = new URL(articleUrl, "http://dummy");
      if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && siteUrl) {
        articleUrl = `${siteUrl}/news/${slug}`;
      }
    } catch {
      // ignore
    }
  }
  if (process.env.NODE_ENV === "production" && typeof articleUrl === "string") {
    if (articleUrl.includes("localhost") || articleUrl.includes("127.0.0.1")) {
      if (siteUrl) {
        articleUrl = `${siteUrl}/news/${slug}`;
      }
    }
  }

  const related = (relatedResult?.articles ?? [])
    .filter((relatedArticle) => relatedArticle.id !== article.id)
    .slice(0, 3);

  return (
    <>
      {/* Article header */}
      <header className="border-b border-line bg-white">
        <div className="animate-fade-up mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          {/* Breadcrumb / category */}
          <nav aria-label="Article location" className="mb-6">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-muted">
              <li>
                <Link
                  href="/news"
                  className="nav-link-transition rounded-sm hover:text-midnight focus-ring"
                >
                  News
                </Link>
              </li>
              {article.category ? (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <Link
                      href={`/categories/${article.category.slug}`}
                      className="nav-link-transition rounded-sm hover:text-midnight focus-ring"
                    >
                      {article.category.name}
                    </Link>
                  </li>
                </>
              ) : null}
            </ol>
          </nav>

          {/* Editorial label */}
          {hasLabel ? (
            <p className="mb-4 inline-flex rounded bg-midnight/6 px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-widest text-slate-muted">
              {formatLabel(article.format)}
            </p>
          ) : null}

          {/* Headline */}
          <h1 className="text-balance font-editorial text-4xl font-semibold leading-[1.06] text-midnight sm:text-5xl lg:text-6xl">
            {article.title}
          </h1>

          {/* Excerpt / standfirst */}
          {article.excerpt ? (
            <p className="mt-5 max-w-3xl text-pretty text-xl leading-relaxed text-slate-muted">
              {article.excerpt}
            </p>
          ) : null}

          {/* Byline and dates */}
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-6 text-sm text-slate-muted">
            {article.byline ? (
              <span className="font-medium text-midnight">{article.byline}</span>
            ) : null}
            {publishedDate ? (
              <time
                dateTime={article.publishedAt ?? undefined}
                className="flex items-center gap-1.5"
              >
                <span aria-hidden="true" className="text-line">
                  —
                </span>
                {publishedDate}
              </time>
            ) : null}
            {updatedDate ? (
              <span className="text-xs italic">Updated {updatedDate}</span>
            ) : null}
          </div>
        </div>
      </header>

      {article.featuredMedia?.kind === "image" &&
      article.featuredMedia.publicUrl ? (
        <figure className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="aspect-[16/9] overflow-hidden rounded-xl border border-line bg-mist">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.featuredMedia.publicUrl}
              alt={article.title}
              width={article.featuredMedia.width ?? 1200}
              height={article.featuredMedia.height ?? 675}
              className="h-full w-full object-cover"
              loading="eager"
              decoding="async"
            />
          </div>
        </figure>
      ) : null}

      {/* Article body */}
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_220px]">
          {/* Main content column */}
          <div>
            {/* Body */}
            <div
              className="prose prose-article"
              dangerouslySetInnerHTML={{ __html: article.body }}
            />

            {/* Source references */}
            {article.sourceReferences.length > 0 ? (
              <aside
                aria-labelledby="sources-heading"
                className="mt-10 rounded-xl border border-line bg-mist/60 p-5"
              >
                <h2
                  id="sources-heading"
                  className="text-xs font-semibold uppercase tracking-widest text-slate-muted"
                >
                  Sources
                </h2>
                <ul className="mt-3 space-y-2">
                  {article.sourceReferences.map((ref, i) => (
                    <li key={i} className="text-sm text-slate-muted">
                      {ref.url ? (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-midnight underline decoration-line underline-offset-2 hover:decoration-midnight"
                        >
                          {ref.title}
                        </a>
                      ) : (
                        <span>{ref.title}</span>
                      )}
                      {ref.publisher ? (
                        <span className="ml-1 text-xs text-slate-muted/70">
                          ({ref.publisher})
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}

            {/* Tags */}
            {article.tags.length > 0 ? (
              <div className="mt-8 flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/search?type=articles&tag=${encodeURIComponent(tag.slug)}`}
                    className="btn-transition rounded-full border border-line bg-mist px-3 py-1 text-xs font-medium text-slate-muted hover:border-midnight/30 hover:text-midnight"
                  >
                    {tag.name}
                  </Link>
                ))}
              </div>
            ) : null}

            {/* Share */}
            <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-8">
              <span className="text-sm font-semibold text-midnight">
                Share this article:
              </span>
              <ShareButton
                title={article.title}
                url={articleUrl}
                articleId={article.id}
              />
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-8">
            {article.category ? (
              <div className="rounded-xl border border-line bg-white p-4 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                  Category
                </p>
                <p className="mt-2 font-editorial text-lg font-semibold text-midnight">
                  {article.category.name}
                </p>
                <ButtonLink
                  href={`/categories/${article.category.slug}`}
                  variant="secondary"
                  className="mt-4 w-full justify-center text-xs"
                >
                  Browse category
                </ButtonLink>
              </div>
            ) : null}

            <div className="rounded-xl border border-line bg-white p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                Navigate
              </p>
              <ButtonLink
                href="/news"
                variant="secondary"
                className="mt-4 w-full justify-center text-xs"
              >
                &larr; All news
              </ButtonLink>
            </div>
          </aside>
        </div>
      </div>

      <ReaderInteractions key={slug} articleSlug={slug} />
      <ViewTracker articleId={article.id} />

      {/* Related articles */}
      {related.length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="border-t border-line bg-mist/40"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <h2
              id="related-heading"
              className="font-editorial text-2xl font-semibold text-midnight sm:text-3xl"
            >
              More from{" "}
              {article.category ? article.category.name : "The Middle Belt Voice"}
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((rel) => (
                <ArticleCard key={rel.id} article={rel} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
