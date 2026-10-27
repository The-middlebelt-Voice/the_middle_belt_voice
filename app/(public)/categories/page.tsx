import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { fetchPublicCategories } from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";
import { PageHeroImage } from "@/components/page-hero-image";

export const metadata = createPageMetadata({
  title: "Categories",
  description:
    "Explore coverage from The Middle Belt Voice by topic and category.",
  path: "/categories",
});

export default async function CategoriesPage() {
  const categories = await fetchPublicCategories().catch(() => []);

  return (
    <>
      <PageHeroImage index={4} />
      <PageIntro
        eyebrow="Categories"
        title="Coverage organized by topic"
        description="Each category brings together published reporting, analysis, and commentary on a specific area of coverage."
      />

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {categories.length === 0 ? (
          <EmptyState
            eyebrow="Topics"
            title="No public categories are available yet."
            description="Published categories will appear here once the editorial team creates them. Each category will link only to content that is publicly available."
            action={<ButtonLink href="/">Return home</ButtonLink>}
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="card-hover group flex flex-col rounded-xl border border-line bg-white p-6 shadow-card hover:border-midnight/15 hover:shadow-card-hover focus-ring"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="inline-block rounded-full bg-accent/10 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-widest text-accent">
                      {category.articleCount}{" "}
                      {category.articleCount === 1 ? "article" : "articles"}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-0.5 text-slate-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-4"
                      >
                        <path d="M3 13 13 3M5 3h8v8" />
                      </svg>
                    </span>
                  </div>
                  <h2 className="mt-4 font-editorial text-2xl font-semibold text-midnight transition-colors duration-150 group-hover:text-midnight-soft">
                    {category.name}
                  </h2>
                  {category.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-muted">
                      {category.description}
                    </p>
                  ) : null}
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-midnight">
                    Browse category
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none"
                    >
                      &rarr;
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
