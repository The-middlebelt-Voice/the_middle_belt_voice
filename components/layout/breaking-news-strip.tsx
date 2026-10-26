import Link from "next/link";
import type { PublicArticle } from "@/lib/api";

interface BreakingNewsStripProps {
  articles: PublicArticle[];
}

/**
 * A static breaking-news strip that shows the N most recent published articles.
 * Uses a CSS ticker animation that pauses on hover.
 * Only rendered when articles are available.
 */
export function BreakingNewsStrip({ articles }: BreakingNewsStripProps) {
  if (articles.length === 0) return null;

  // Duplicate items so the ticker loops seamlessly
  const items = [...articles, ...articles];

  return (
    <div
      className="border-b border-accent/30 bg-midnight-deep"
      aria-label="Latest headlines"
    >
      <div className="mx-auto flex h-9 w-full max-w-7xl items-center overflow-hidden px-4 sm:px-6 lg:px-8">
        {/* Label */}
        <div className="mr-4 flex shrink-0 items-center gap-2">
          <span
            className="size-1.5 animate-[pulse-dot_2s_ease-in-out_infinite] rounded-full bg-accent"
            aria-hidden="true"
          />
          <span className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-accent">
            Latest
          </span>
        </div>

        {/* Divider */}
        <div className="mr-4 h-3.5 w-px shrink-0 bg-white/20" aria-hidden="true" />

        {/* Ticker */}
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <ul
            className="ticker-track motion-reduce:animate-none"
            aria-label="Latest article headlines"
          >
            {items.map((article, idx) => (
              <li key={`${article.id}-${idx}`} className="inline-flex items-center gap-4 shrink-0">
                <Link
                  href={`/news/${article.slug}`}
                  className="text-[0.78rem] font-medium text-white/75 transition-colors duration-150 hover:text-white focus-visible:rounded focus-ring"
                  tabIndex={idx < articles.length ? 0 : -1}
                >
                  {article.title}
                </Link>
                {article.category && (
                  <span className="text-[0.65rem] font-semibold uppercase tracking-widest text-white/30">
                    {article.category.name}
                  </span>
                )}
                <span className="text-white/20" aria-hidden="true">
                  ·
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* View all */}
        <Link
          href="/news"
          className="ml-4 shrink-0 text-[0.65rem] font-semibold uppercase tracking-widest text-gold/80 transition-colors duration-150 hover:text-gold focus-ring rounded"
        >
          All news
        </Link>
      </div>
    </div>
  );
}
