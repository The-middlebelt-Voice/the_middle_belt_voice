import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArticleCard, ArticleCardSkeleton } from "@/components/article-card";
import { PageIntro } from "@/components/page-intro";
import { Pagination } from "@/components/pagination";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { fetchArticleList } from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";
import { PageHeroImage } from "@/components/page-hero-image";

// export const dynamic = "force-dynamic";
// export const revalidate = 0;

export const metadata = createPageMetadata({
  title: "News",
  description:
    "Published news, reporting, and analysis from The Middle Belt Voice.",
  path: "/news",
});

const PAGE_SIZE = 12;

interface NewsPageProps {
  searchParams: Promise<{ page?: string }>;
}

async function NewsResults({ searchParams }: NewsPageProps) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const result = await fetchArticleList({
    page,
    limit: PAGE_SIZE,
  }).catch(() => null);

  if (!result) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Notice title="News is temporarily unavailable.">
          <p>
            The content service could not be reached. Try again shortly or
            return to the homepage.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <ButtonLink href="/news">Try again</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              Return home
            </ButtonLink>
          </div>
        </Notice>
      </section>
    );
  }

  const { articles, meta } = result;

  if (meta.total > 0 && page > meta.totalPages) {
    redirect(`/news?page=${meta.totalPages}`);
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {meta.total === 0 ? (
        <EmptyState
          eyebrow="News archive"
          title="No stories have been published yet."
          description="This page lists published stories in reverse chronological order. Drafts, scheduled articles, and internal notes are never shown here."
          action={<ButtonLink href="/about">About the publication</ButtonLink>}
        />
      ) : (
        <>
          <div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-label={`Articles, page ${meta.page} of ${meta.totalPages}`}
          >
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            pageSize={meta.pageSize}
            itemLabel="article"
            label="News pagination"
            hrefForPage={(nextPage) => `/news?page=${nextPage}`}
          />
        </>
      )}
    </section>
  );
}

function NewsResultsFallback() {
  return (
    <section
      className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      aria-busy="true"
      aria-label="Loading news"
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <ArticleCardSkeleton key={index} />
        ))}
      </div>
    </section>
  );
}

export default function NewsPage({ searchParams }: NewsPageProps) {
  return (
    <>
      <PageHeroImage index={0} />
      <PageIntro
        eyebrow="News"
        title="Published reporting and analysis"
        description="Browse the latest stories from The Middle Belt Voice."
      />

      <Suspense fallback={<NewsResultsFallback />}>
        <NewsResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}
