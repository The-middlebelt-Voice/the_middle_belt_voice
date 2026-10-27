import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { MagazineCard } from "@/components/magazine-card";
import { SectionHeading } from "@/components/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { siteConfig } from "@/lib/site";
import { HomeHero } from "@/components/home/home-hero";
import { fetchPublishedArticles, fetchPublicCategories, fetchPublicMagazines } from "@/lib/api";

/* §11 — small staggered reveal for the featured grid only (never long feeds). */
const CARD_REVEAL_DELAYS = [
  "",
  "animation-delay-75",
  "animation-delay-150",
  "animation-delay-200",
];

export const metadata: Metadata = {
  title: { absolute: siteConfig.name },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "/",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

export default async function HomePage() {
  // Fetch all data in parallel; degrade gracefully on failure
  const [articles, categories, magazines] = await Promise.all([
    fetchPublishedArticles().catch(() => []),
    fetchPublicCategories().catch(() => []),
    fetchPublicMagazines().catch(() => []),
  ]);

  const featuredArticle = articles[0] ?? null;
  const sideArticles = articles.slice(1, 5);
  const gridArticles = articles.slice(5, 9);
  const latestArticles = articles.slice(1, 7);
  const magazineHighlights = magazines.slice(0, 3);

  return (
    <>
      <HomeHero />

      {/* ── Editorial Hero (3-column) ─────────────────────────────────── */}
      <section
        aria-labelledby="hero-heading"
        className="border-b border-line bg-white"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:grid lg:grid-cols-[260px_1fr_260px] lg:gap-8 lg:px-8 lg:py-14">
          {/* Left: publication statement */}
          <aside className="hidden flex-col justify-between lg:flex">
            <div>
              <div className="h-0.5 w-10 bg-[#f21f26]" aria-hidden="true" />
              <h1
                id="hero-heading"
                className="mt-4 font-editorial text-2xl font-semibold leading-snug text-midnight"
              >
                {siteConfig.name}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                Political news, public affairs reporting, and digital magazines
                from Nigeria&apos;s Middle Belt.
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <ButtonLink href="/news" className="justify-center text-xs">
                  Explore news
                </ButtonLink>
                <ButtonLink
                  href="/about"
                  variant="secondary"
                  className="justify-center text-xs"
                >
                  About us
                </ButtonLink>
              </div>
            </div>

            {/* Coverage areas */}
            <div className="mt-8 border-t border-line pt-6">
              <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
                Coverage
              </p>
              <ul className="mt-3 space-y-2">
                {["Politics", "Public Affairs", "Community", "Magazines"].map(
                  (area) => (
                    <li
                      key={area}
                      className="flex items-center gap-2 text-xs text-slate-muted"
                    >
                      <span
                        className="size-1 rounded-full bg-[#f21f26]"
                        aria-hidden="true"
                      />
                      {area}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </aside>

          {/* Center: featured article */}
          <div className="min-w-0">
            {/* Mobile heading (hidden on desktop since it's in the aside) */}
            <div className="mb-6 lg:hidden">
              <h1 className="font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
                {siteConfig.name}
              </h1>
              <p className="mt-2 text-sm text-slate-muted">
                Political news, public affairs reporting, and digital magazines
                from Nigeria&apos;s Middle Belt.
              </p>
            </div>

            {featuredArticle ? (
              <article className="article-card card-hover group relative animate-fade-up overflow-hidden rounded-xl border border-line bg-white shadow-card hover:border-midnight/15 hover:shadow-card-hover">
                {/* Featured image */}
                {featuredArticle.featuredMedia?.kind === "image" ? (
                  <div className="aspect-[16/9] overflow-hidden bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featuredArticle.featuredMedia.publicUrl ?? "/api/placeholder"}
                      alt=""
                      aria-hidden="true"
                      width={featuredArticle.featuredMedia.width ?? 900}
                      height={featuredArticle.featuredMedia.height ?? 506}
                      className="article-card-image h-full w-full object-cover motion-reduce:transform-none"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                ) : (
                  <div className="aspect-[16/9] bg-gradient-to-br from-midnight to-midnight-soft" />
                )}

                <div className="p-5 sm:p-6">
                  {/* Category + format */}
                  <div className="flex flex-wrap items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-widest">
                    {featuredArticle.category && (
                      <span className="text-[#f21f26]">
                        {featuredArticle.category.name}
                      </span>
                    )}
                  </div>

                  {/* Headline */}
                  <h2 className="article-card-title mt-2 font-editorial text-2xl font-semibold leading-tight text-midnight transition-colors duration-150 motion-reduce:transition-none group-hover:text-midnight-soft sm:text-3xl">
                    <Link
                      href={`/news/${featuredArticle.slug}`}
                      className="stretched-link focus-ring"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h2>

                  {featuredArticle.excerpt && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-muted">
                      {featuredArticle.excerpt}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-muted">
                    {featuredArticle.byline && (
                      <span className="font-medium text-charcoal">
                        {featuredArticle.byline}
                      </span>
                    )}
                    {featuredArticle.publishedAt && (
                      <time dateTime={featuredArticle.publishedAt}>
                        {new Date(featuredArticle.publishedAt).toLocaleDateString(
                          "en-NG",
                          { day: "numeric", month: "long", year: "numeric" },
                        )}
                      </time>
                    )}
                  </div>
                </div>
              </article>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center rounded-xl border border-dashed border-midnight/20 bg-mist p-8 text-center">
            <div>
              <div className="h-0.5 w-10 rounded-full bg-[#f21f26] mx-auto" />
              <p className="mt-4 font-editorial text-xl font-semibold text-midnight">
                Stories coming soon
              </p>
              <p className="mt-2 text-sm text-slate-muted">
                The editorial team is preparing the first publications.
              </p>
            </div>
              </div>
            )}
          </div>

          {/* Right: secondary stories */}
          <aside className="mt-8 lg:mt-0">
            <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
              More stories
            </p>

            {sideArticles.length > 0 ? (
              <ul className="mt-3 divide-y divide-line">
                {sideArticles.map((article) => (
                  <li key={article.id} className="article-card group py-4 first:pt-0">
                    <div className="flex gap-3">
                      {article.featuredMedia?.kind === "image" && (
                        <div className="mt-0.5 size-16 shrink-0 overflow-hidden rounded-md bg-mist">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={article.featuredMedia.publicUrl ?? "/api/placeholder"}
                            alt=""
                            aria-hidden="true"
                            width={64}
                            height={64}
                            className="article-card-image h-full w-full object-cover motion-reduce:transform-none"
                            loading="lazy"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        {article.category && (
                          <p className="text-[0.62rem] font-semibold uppercase tracking-widest text-[#f21f26]">
                            {article.category.name}
                          </p>
                        )}
                        <h3 className="article-card-title mt-0.5 font-editorial text-sm font-semibold leading-snug text-midnight transition-colors duration-150 motion-reduce:transition-none group-hover:text-midnight-soft">
                          <Link
                            href={`/news/${article.slug}`}
                            className="focus-ring"
                          >
                            {article.title}
                          </Link>
                        </h3>
                        {article.publishedAt && (
                          <time
                            dateTime={article.publishedAt}
                            className="mt-1 text-[0.68rem] text-slate-muted"
                          >
                            {new Date(article.publishedAt).toLocaleDateString(
                              "en-NG",
                              { day: "numeric", month: "short" },
                            )}
                          </time>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-muted">
                More stories will appear here as they are published.
              </p>
            )}

            <ButtonLink
              href="/news"
              variant="ghost"
              className="mt-4 w-full justify-center text-xs border border-line hover:border-midnight/30"
            >
              All stories &rarr;
            </ButtonLink>
          </aside>
        </div>
      </section>

      {/* ── Category navigation ─────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section
          aria-label="Browse by category"
          className="border-b border-line bg-white"
        >
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 overflow-x-auto py-3 scrollbar-none">
              <Link
                href="/news"
                className="btn-transition shrink-0 rounded-full border border-midnight bg-midnight px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-white hover:bg-midnight-soft"
              >
                All news
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="btn-transition shrink-0 rounded-full border border-line bg-transparent px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-slate-muted hover:border-midnight/30 hover:bg-mist hover:text-midnight"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Featured articles grid ───────────────────────────────────────── */}
      {gridArticles.length > 0 && (
        <section
          aria-labelledby="featured-heading"
          className="border-b border-line bg-mist/40"
        >
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <SectionHeading
              headingId="featured-heading"
              eyebrow="Featured"
              title="From the newsroom"
              action={
                <ButtonLink href="/news" variant="ghost">
                  View all news
                </ButtonLink>
              }
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {gridArticles.map((article, index) => (
                <div
                  key={article.id}
                  className={[
                    "h-full animate-fade-up",
                    CARD_REVEAL_DELAYS[index] ?? "animation-delay-200",
                  ].join(" ")}
                >
                  <ArticleCard article={article} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Latest news ─────────────────────────────────────────────────── */}
      <section
        aria-labelledby="latest-heading"
        className="bg-white"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <SectionHeading
            headingId="latest-heading"
            eyebrow="Newsroom"
            title="Latest stories"
            action={
              <ButtonLink href="/news" variant="ghost">
                View all news
              </ButtonLink>
            }
          />

          {latestArticles.length === 0 ? (
            <EmptyState
              className="mt-8"
              eyebrow="No published stories"
              title="The newsroom is preparing its first stories."
              description="When reporting is ready for publication it will appear here and in the news section."
              action={
                <ButtonLink href="/about" variant="secondary">
                  About the publication
                </ButtonLink>
              }
            />
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Magazine highlights ──────────────────────────────────────────── */}
      <section
        aria-labelledby="magazines-heading"
        className="border-t border-line bg-midnight text-white"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-white/60">
                Digital editions
              </p>
              <h2
                id="magazines-heading"
                className="mt-2 font-editorial text-3xl font-semibold leading-tight sm:text-4xl"
              >
                Magazines
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                Long-form digital editions for focused reading.
              </p>
            </div>
            <ButtonLink href="/magazines" className="shrink-0">
              Browse all editions
            </ButtonLink>
          </div>

          {magazineHighlights.length === 0 ? (
            <div className="mt-8 rounded-xl border border-white/10 p-8 text-center">
              <p className="font-editorial text-xl font-semibold text-white/60">
                Magazine editions coming soon
              </p>
              <p className="mt-2 text-sm text-white/40">
                Published editions will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {magazineHighlights.map((magazine) => (
                <MagazineCard key={magazine.id} magazine={magazine} dark />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Newsletter / Subscribe CTA ────────────────────────────────────── */}
      <section
        aria-labelledby="subscribe-heading"
        className="border-t border-line bg-mist/60"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card sm:p-12">
            <div className="mx-auto max-w-2xl">
              <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
                Stay informed
              </p>
              <h2
                id="subscribe-heading"
                className="mt-3 font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl"
              >
                Get the latest from The Middle Belt Voice
              </h2>
              <p className="mt-4 text-pretty leading-relaxed text-slate-muted">
                Subscribe to receive updates when new stories are published in
                the topics you care about. No account required.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <ButtonLink href="/subscribe" className="justify-center">
                  Subscribe to updates
                </ButtonLink>
                <ButtonLink
                  href="/categories"
                  variant="secondary"
                  className="justify-center"
                >
                  Browse topics
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
