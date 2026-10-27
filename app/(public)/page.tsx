import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { MagazineCard } from "@/components/magazine-card";
import { SectionHeading } from "@/components/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { siteConfig } from "@/lib/site";
import { HomeHeroNew } from "@/components/home/home-hero-new";
import { EditorialCategories } from "@/components/editorial-categories";
import { fetchPublishedArticles, fetchPublicCategories, fetchPublicMagazines } from "@/lib/api";

/* §11 — small staggered reveal for the featured grid only (never long feeds). */
const CARD_REVEAL_DELAYS = [
  "",
  "animation-delay-75",
  "animation-delay-150",
  "animation-delay-200",
];

//  export const dynamic = "force-dynamic";
//  export const revalidate = 0;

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
      <HomeHeroNew />
      <EditorialCategories />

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
      <section aria-labelledby="latest-heading" className="bg-white">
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
