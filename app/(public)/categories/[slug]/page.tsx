import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArticleCard } from "@/components/article-card";
import { PageIntro } from "@/components/page-intro";
import { Pagination } from "@/components/pagination";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  fetchArticleList,
  fetchPublicCategoryBySlug,
} from "@/lib/api";
import { siteConfig } from "@/lib/site";

const PAGE_SIZE = 12;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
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

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, { page: pageParam }] = await Promise.all([
    params,
    searchParams,
  ]);
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);

  const [category, result] = await Promise.all([
    fetchPublicCategoryBySlug(slug).catch(() => null),
    fetchArticleList({ category: slug, page, limit: PAGE_SIZE }).catch(
      () => null,
    ),
  ]);

  if (!category) {
    notFound();
  }

  if (result && result.meta.total > 0 && page > result.meta.totalPages) {
    redirect(`/categories/${slug}?page=${result.meta.totalPages}`);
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
        {!result ? (
          <Notice title="Stories are temporarily unavailable.">
            <p>
              The content service could not be reached. Try again shortly or
              browse other categories.
            </p>
            <div className="mt-4">
              <ButtonLink href={`/categories/${slug}`}>Try again</ButtonLink>
            </div>
          </Notice>
        ) : result.meta.total === 0 ? (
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
              {result.meta.total}{" "}
              {result.meta.total === 1 ? "article" : "articles"} in this
              category
            </p>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.articles.map((article) => (
                <li key={article.id}>
                  <ArticleCard article={article} />
                </li>
              ))}
            </ul>
            <Pagination
              page={result.meta.page}
              totalPages={result.meta.totalPages}
              total={result.meta.total}
              pageSize={result.meta.pageSize}
              itemLabel="article"
              label={`${category.name} pagination`}
              hrefForPage={(nextPage) =>
                `/categories/${slug}?page=${nextPage}`
              }
            />
          </>
        )}
      </section>
    </>
  );
}
