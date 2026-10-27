import Link from "next/link";
import type { PublicArticle } from "@/lib/api";

interface BreakingNewsStripProps {
  articles: PublicArticle[];
}

export function BreakingNewsStrip({ articles }: BreakingNewsStripProps) {
  if (articles.length === 0) return null;

  const items = articles.slice(0, 4);

  return (
    <div
      className="border-b border-[#d9dde2] bg-white"
      aria-label="Trending headlines"
    >
      <div className="mx-auto flex h-11 w-full max-w-[1400px] items-center gap-4 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {/* Label */}
        <div className="flex shrink-0 items-center">
          <span className="rounded bg-[#f21f26] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            TRENDING
          </span>
        </div>

        {/* Headlines */}
        <div className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto">
          {items.map((article, idx) => (
            <div
              key={article.id}
              className="flex shrink-0 items-center gap-6"
            >
              <Link
                href={`/news/${article.slug}`}
                className="text-sm text-[#10202f] transition-colors duration-150 hover:underline focus-ring"
              >
                {article.title}
              </Link>
              {idx < items.length - 1 && (
                <span
                  className="hidden h-4 w-px bg-[#d9dde2] sm:block"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>

        {/* LIVE TV if exists - only show if we want, but per requirements only if exists; we'll skip */}
      </div>
    </div>
  );
}
