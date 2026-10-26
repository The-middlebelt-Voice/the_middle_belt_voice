import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { SectionHeading } from "@/components/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { coverageAreas, siteConfig } from "@/lib/site";
import { fetchPublishedArticles } from "@/lib/api";

export const metadata: Metadata = {
  title: { absolute: siteConfig.name },
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "/",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

const destinations = [
  {
    href: "/news",
    title: "News",
    description:
      "Reporting and analysis on politics, public affairs, and the issues shaping the region.",
  },
  {
    href: "/categories",
    title: "Categories",
    description:
      "A clear way to explore coverage by the topics and communities that matter to you.",
  },
  {
    href: "/magazines",
    title: "Magazines",
    description:
      "A dedicated reading space for long-form digital editions from The Middle Belt Voice.",
  },
  {
    href: "/about",
    title: "About",
    description:
      "Learn about the publication's purpose, editorial focus, and approach to responsible reporting.",
  },
] as const;

export default async function HomePage() {
  // Fetch the latest articles; degrade gracefully if the API is unavailable
  const articles = await fetchPublishedArticles().catch(() => []);

  // Show the three most recent on the homepage
  const latestArticles = articles.slice(0, 3);
  const featuredArticle = latestArticles[0] ?? null;
  const remainingArticles = latestArticles.slice(1);

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.45fr_1fr] lg:items-center lg:px-8 lg:py-24">
          <div>
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-slate-muted">
              <span className="h-px w-8 bg-gold" aria-hidden="true" />
              News, public affairs, and digital editions
            </p>
            <h1 className="mt-6 max-w-3xl text-balance font-editorial text-5xl font-semibold leading-[1.02] text-midnight sm:text-6xl lg:text-7xl">
              Reporting the Middle Belt with clarity and context.
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-slate-muted">
              {siteConfig.name} is a digital publication for political news,
              public affairs reporting, analysis, commentary, and magazine
              journalism.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/news">Explore news</ButtonLink>
              <ButtonLink href="/about" variant="secondary">
                About the publication
              </ButtonLink>
            </div>
          </div>

          <aside className="rounded-2xl bg-midnight p-7 text-white shadow-card sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-soft">
              Publication focus
            </p>
            <p className="mt-4 font-editorial text-3xl font-semibold leading-tight">
              A considered view of the region.
            </p>
            <ul className="mt-7 divide-y divide-white/10 border-y border-white/10">
              {coverageAreas.map((area) => (
                <li
                  key={area.title}
                  className="py-3.5 text-sm font-medium text-white/80"
                >
                  {area.title}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-white/60">
              Newsroom updates and editorial standards will be documented as
              they are approved for publication.
            </p>
          </aside>
        </div>
      </section>

      {/* Latest stories */}
      <section
        aria-labelledby="latest-stories-heading"
        className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8"
      >
        <SectionHeading
          headingId="latest-stories-heading"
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
                Learn about the publication
              </ButtonLink>
            }
          />
        ) : (
          <div className="mt-8">
            {/* Featured article */}
            {featuredArticle ? (
              <div className="mb-6">
                <ArticleCard article={featuredArticle} featured />
              </div>
            ) : null}

            {/* Remaining two articles */}
            {remainingArticles.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {remainingArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Section discovery */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <SectionHeading
            eyebrow="Explore"
            title="Find your way around the publication"
            description="Explore sections, topics, and digital editions."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {destinations.map((destination, index) => (
              <Link
                key={destination.href}
                href={destination.href}
                className="group flex flex-col rounded-2xl border border-line bg-mist/60 p-6 transition-colors hover:border-midnight/30 hover:bg-mist"
              >
                <span className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-editorial text-2xl font-semibold text-midnight">
                  {destination.title}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-muted">
                  {destination.description}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-midnight">
                  Open section
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                  >
                    &rarr;
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Magazine spotlight */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="grid gap-8 rounded-2xl bg-midnight p-7 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-soft">
              Digital editions
            </p>
            <h2 className="mt-3 font-editorial text-3xl font-semibold leading-tight sm:text-4xl">
              A dedicated home for magazine reading.
            </h2>
            <p className="mt-4 text-pretty leading-relaxed text-white/70">
              The magazine section will present published editions with a
              focused reading experience across phones, tablets, and desktops.
            </p>
          </div>
          <ButtonLink href="/magazines" variant="gold">
            Visit magazines
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
