import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { fetchPublicCategories } from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";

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
      <PageIntro
        eyebrow="Categories"
        title="Coverage organized by topic"
        description="Each category brings together published reporting, analysis, and commentary on a specific area of coverage."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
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
                  className="group flex flex-col rounded-2xl border border-line bg-white p-6 shadow-card transition-colors hover:border-midnight/30 hover:bg-mist"
                >
                  <span className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                    {category.articleCount}{" "}
                    {category.articleCount === 1 ? "article" : "articles"}
                  </span>
                  <h2 className="mt-3 font-editorial text-2xl font-semibold text-midnight group-hover:text-midnight-soft">
                    {category.name}
                  </h2>
                  {category.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-muted">
                      {category.description}
                    </p>
                  ) : null}
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-midnight">
                    Browse category
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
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
