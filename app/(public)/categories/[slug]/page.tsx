import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArticleCard } from "@/components/article-card";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  fetchPublicCategoryBySlug,
  fetchArticlesByCategory,
} from "@/lib/api";
import { siteConfig } from "@/lib/site";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await fetchPublicCategoryBySlug(slug).catch(() => null);

  if (!category) {
    return {
      title: "Category not found",
    };
  }

  const title = `${category.name} — ${siteConfig.name}`;
  const description =
    category.description ??
    `Published reporting and coverage in the ${category.name} category from ${siteConfig.name}.`;

  return {
    title: category.name,
    description,
    alternates: {
      canonical: `/categories/${slug}`,
    },
    openGraph: {
      type: "website",
      locale: "en_NG",
      siteName: siteConfig.name,
      title,
      description,
      url: `/categories/${slug}`,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;

  const [category, articles] = await Promise.all([
    fetchPublicCategoryBySlug(slug).catch(() => null),
    fetchArticlesByCategory(slug).catch(() => []),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <>
      <PageIntro
        eyebrow="Category"
        title={category.name}
        description={
          category.description ??
          `Published reporting and coverage in the ${category.name} category.`
        }
      >
        <ButtonLink href="/categories" variant="secondary">
          &larr; All categories
        </ButtonLink>
      </PageIntro>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {articles.length === 0 ? (
          <EmptyState
            eyebrow={category.name}
            title="No published articles in this category yet."
            description="Reporting assigned to this category will appear here once it has been published."
            action={
              <ButtonLink href="/categories" variant="secondary">
                Browse other categories
              </ButtonLink>
            }
          />
        ) : (
          <>
            <p className="mb-8 text-sm text-slate-muted">
              {articles.length}{" "}
              {articles.length === 1 ? "article" : "articles"} in this category
            </p>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <li key={article.id}>
                  <ArticleCard article={article} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
