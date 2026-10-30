"use client";

/**
 * CategoryFilterSection
 *
 * Replaces the static EditorialCategories areas-of-focus section with a
 * dynamic category filter + article listing combination.
 *
 * Server passes:
 *   - initialCategories: only categories that have at least one published post
 *   - initialArticles:   the first page of all published articles (for All)
 *
 * Client manages:
 *   - activeSlug: the currently selected category slug (null = All)
 *   - articles: the currently displayed articles (updated via API on filter change)
 *   - status: "idle" | "loading" | "error"
 *
 * Architecture:
 *   - Category nav replaces EditorialCategories directly below the hero.
 *   - Article list replaces the previous "Latest stories" section.
 *   - Filtering calls fetchArticleList() on the browser side through /api proxy.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  fetchArticleList,
  type PublicArticle,
  type PublicCategory,
} from "@/lib/api";
import { ArticleSummaryRow, ArticleSummaryRowSkeleton } from "@/components/article-summary-row";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface CategoryFilterSectionProps {
  /** Active categories with at least one published post (from server). */
  initialCategories: PublicCategory[];
  /** First-page articles for the "All" view (from server, avoids extra request). */
  initialArticles: PublicArticle[];
}

const ARTICLES_PER_PAGE = 6;

export function CategoryFilterSection({
  initialCategories,
  initialArticles,
}: CategoryFilterSectionProps) {
  const shouldReduceMotion = useReducedMotion();

  // ── Category scroll state (mirrors EditorialCategories UX) ──────────
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(280, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  };

  // ── Filter + article state ───────────────────────────────────────────
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [articles, setArticles] = useState<PublicArticle[]>(initialArticles);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Track the latest request to discard stale responses
  const requestIdRef = useRef(0);

  const loadArticles = useCallback(async (categorySlug: string | null) => {
    const thisRequest = ++requestIdRef.current;
    setStatus("loading");
    setErrorMessage(null);

    try {
      const result = await fetchArticleList({
        category: categorySlug ?? undefined,
        limit: ARTICLES_PER_PAGE,
        page: 1,
        sort: "newest",
      });

      // Discard if a newer request has already been issued
      if (thisRequest !== requestIdRef.current) return;

      setArticles(result.articles);
      setStatus("idle");
    } catch {
      if (thisRequest !== requestIdRef.current) return;
      setStatus("error");
      setErrorMessage(
        "Could not load articles. Please try again.",
      );
    }
  }, []);

  const handleSelectCategory = (slug: string | null) => {
    if (slug === activeSlug) return; // no-op on same selection
    setActiveSlug(slug);

    if (slug === null) {
      // Restore server-provided initial articles for "All"
      // (avoids a round trip when user taps All after changing category)
      setArticles(initialArticles);
      setStatus("idle");
      setErrorMessage(null);
      // Still re-fetch so data is fresh in case time has passed
      void loadArticles(null);
    } else {
      void loadArticles(slug);
    }
  };

  const handleRetry = () => {
    void loadArticles(activeSlug);
  };

  // ── Derived values ───────────────────────────────────────────────────
  const activeCategory =
    activeSlug !== null
      ? initialCategories.find((c) => c.slug === activeSlug) ?? null
      : null;

  const sectionTitle = activeCategory
    ? activeCategory.name
    : "Latest stories";

  return (
    <>
      {/* ── Category filter nav ───────────────────────────────────────── */}
      <section
        aria-label="Filter stories by category"
        className="border-b border-line bg-white"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center gap-2 py-3">
            {/* Left scroll button (desktop only) */}
            <button
              type="button"
              onClick={() => scrollByAmount("left")}
              disabled={!canScrollLeft}
              aria-label="Scroll categories left"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-midnight shadow-sm transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 lg:flex"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-4"
              >
                <path
                  fillRule="evenodd"
                  d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {/* Scrollable pill row */}
            <div
              ref={scrollRef}
              className="flex flex-1 items-center gap-2 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {/* All button */}
              <FilterPill
                label="All"
                isActive={activeSlug === null}
                onSelect={() => handleSelectCategory(null)}
                shouldReduceMotion={shouldReduceMotion ?? false}
              />

              {/* Dynamic category pills */}
              {initialCategories.map((category) => (
                <FilterPill
                  key={category.slug}
                  label={category.name}
                  isActive={activeSlug === category.slug}
                  onSelect={() => handleSelectCategory(category.slug)}
                  shouldReduceMotion={shouldReduceMotion ?? false}
                />
              ))}
            </div>

            {/* Right scroll button (desktop only) */}
            <button
              type="button"
              onClick={() => scrollByAmount("right")}
              disabled={!canScrollRight}
              aria-label="Scroll categories right"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-midnight shadow-sm transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 lg:flex"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-4"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* ── Filtered article listing ──────────────────────────────────── */}
      <section aria-labelledby="filtered-stories-heading" className="bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-slate-muted">
                Newsroom
              </p>
              <h2
                id="filtered-stories-heading"
                className="mt-1.5 font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl"
              >
                {sectionTitle}
              </h2>
            </div>
            <ButtonLink href="/news" variant="ghost" className="shrink-0 self-start sm:self-auto">
              View all news
            </ButtonLink>
          </div>

          <div
            className={[
              "mt-8",
              "transition-opacity",
              shouldReduceMotion ? "" : "duration-200",
              status === "loading" ? "opacity-60" : "opacity-100",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {/* Loading skeletons */}
            {status === "loading" && articles.length === 0 && (
              <div className="space-y-4" aria-label="Loading stories">
                {Array.from({ length: 4 }).map((_, i) => (
                  <ArticleSummaryRowSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Error state */}
            {status === "error" && (
              <div className="rounded-xl border border-error-soft bg-error-soft px-6 py-8 text-center">
                <p className="font-semibold text-error">
                  {errorMessage ?? "Something went wrong."}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="btn-transition mt-4 inline-flex items-center gap-1.5 rounded-full border border-error/30 bg-white px-4 py-2 text-xs font-semibold text-error hover:bg-error-soft focus-ring"
                >
                  Try again
                </button>
              </div>
            )}

            {/* Empty state */}
            {status !== "loading" &&
              status !== "error" &&
              articles.length === 0 && (
                <EmptyState
                  eyebrow={
                    activeCategory
                      ? `No stories in ${activeCategory.name}`
                      : "No published stories"
                  }
                  title={
                    activeCategory
                      ? `No published articles in ${activeCategory.name} yet.`
                      : "The newsroom is preparing its first stories."
                  }
                  description={
                    activeCategory
                      ? "Select All or a different category to browse other stories."
                      : "When reporting is ready for publication it will appear here and in the news section."
                  }
                  action={
                    activeCategory ? (
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(null)}
                        className="btn-transition inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-midnight hover:border-midnight/30 hover:bg-mist focus-ring"
                      >
                        Show all stories
                      </button>
                    ) : (
                      <ButtonLink href="/about" variant="secondary">
                        About the publication
                      </ButtonLink>
                    )
                  }
                />
              )}

            {/* Article list */}
            {status !== "error" && articles.length > 0 && (
              <div className="space-y-4">
                {articles.map((article) => (
                  <ArticleSummaryRow key={article.id} article={article} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

// ── FilterPill ─────────────────────────────────────────────────────────────────

interface FilterPillProps {
  label: string;
  isActive: boolean;
  onSelect: () => void;
  shouldReduceMotion: boolean;
}

function FilterPill({ label, isActive, onSelect, shouldReduceMotion }: FilterPillProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      className={[
        "snap-start inline-flex min-h-9 shrink-0 items-center rounded-full border px-4 text-xs font-semibold uppercase tracking-widest",
        shouldReduceMotion ? "" : "transition-colors duration-150",
        isActive
          ? "border-[#f21f26] bg-[#f21f26] text-white shadow-sm"
          : "border-line bg-white text-slate-muted hover:border-[#f21f26]/60 hover:bg-[#f21f26]/5 hover:text-midnight focus-ring",
        "focus-ring",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label}
    </button>
  );
}
