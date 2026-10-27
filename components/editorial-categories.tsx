"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

const EDITORIAL_CATEGORIES = [
  { label: "Politics", slug: "politics" },
  { label: "Current Affairs", slug: "current-affairs" },
  { label: "Governance", slug: "governance" },
  { label: "Security", slug: "security" },
  { label: "Middle Belt", slug: "middle-belt" },
  { label: "National News", slug: "national-news" },
  { label: "Business & Economy", slug: "business-economy" },
  { label: "Education", slug: "education" },
  { label: "Culture & Heritage", slug: "culture-heritage" },
  { label: "Opinion", slug: "opinion" },
];

export function EditorialCategories() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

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
  }, []);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(280, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: shouldReduceMotion ? "auto" : "smooth" });
  };

  return (
    <section
      aria-label="Editorial categories"
      className="border-b border-line bg-white"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center gap-2 py-3">
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            disabled={!canScrollLeft}
            aria-label="Scroll categories left"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-midnight shadow-sm transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 lg:flex"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-4">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <div
            ref={scrollRef}
            className="flex flex-1 items-center gap-2 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {EDITORIAL_CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="snap-start inline-flex min-h-9 shrink-0 items-center rounded-full border border-line bg-white px-4 text-xs font-semibold uppercase tracking-widest text-slate-muted transition-colors duration-150 hover:border-[#f21f26]/60 hover:bg-[#f21f26]/5 hover:text-midnight focus-ring"
              >
                {category.label}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            disabled={!canScrollRight}
            aria-label="Scroll categories right"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-midnight shadow-sm transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 lg:flex"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-4">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
