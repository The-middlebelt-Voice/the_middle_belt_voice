import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { fetchPublishedArticles } from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";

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

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const allArticles = await fetchPublishedArticles().catch(() => []);
  const total = allArticles.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const articles = allArticles.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <>
      <PageIntro
        eyebrow="News"
        title="Reporting from across the Middle Belt"
        description="Published news, reporting, analysis, and commentary from The Middle Belt Voice editorial team."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {total === 0 ? (
          <EmptyState
            eyebrow="News archive"
            title="No stories have been published yet."
            description="This page lists published stories in reverse chronological order. Drafts, scheduled articles, and internal notes are never shown here."
            action={<ButtonLink href="/about">About the publication</ButtonLink>}
          />
        ) : (
          <>
            {/* Article grid */}
            <div
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              aria-label={`Articles, page ${safePage} of ${totalPages}`}
            >
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                className="mt-12 flex items-center justify-between border-t border-line pt-8"
                aria-label="News pagination"
              >
                <p className="text-sm text-slate-muted">
                  {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}{" "}
                  article{total !== 1 ? "s" : ""}
                </p>
                <div className="flex gap-2">
                  {safePage > 1 ? (
                    <Link
                      href={`/news?page=${safePage - 1}`}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-midnight transition hover:border-midnight/30 hover:bg-mist focus-visible:outline-gold"
                    >
                      &larr; Previous
                    </Link>
                  ) : null}
                  {safePage < totalPages ? (
                    <Link
                      href={`/news?page=${safePage + 1}`}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-midnight transition hover:border-midnight/30 hover:bg-mist focus-visible:outline-gold"
                    >
                      Next &rarr;
                    </Link>
                  ) : null}
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </>
  );
}
