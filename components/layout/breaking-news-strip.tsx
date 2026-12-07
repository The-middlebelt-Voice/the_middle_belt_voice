"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicArticle } from "@/lib/api";

interface BreakingNewsStripProps {
  articles: PublicArticle[];
}

/**
 * Breaking-news / trending strip per animation skill §8:
 * - Ticker scrolls continuously but pauses on hover, focus, or explicit control.
 * - Content is duplicated so translateX(-50%) loops seamlessly.
 * - The paused state becomes horizontally scrollable so every headline remains
 *   reachable, including when reduced-motion stops the animation.
 * - Reduced-motion is detected in JS for the control state and handled in CSS.
 */
export function BreakingNewsStrip({ articles }: BreakingNewsStripProps) {
  const [userPaused, setUserPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);

    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  if (articles.length === 0) return null;

  // Duplicate so the seamless loop works (translateX(-50%) scrolls one full copy)
  const items = [...articles, ...articles];
  const paused = userPaused || reduceMotion;

  return (
    <div
      role="region"
      aria-label="Trending headlines"
      className="border-b border-line-dark bg-white"
    >
      <div className="mx-auto flex h-10 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* Label */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Pulsing dot per §8 — indicates live/trending, pauses with reduced-motion */}
          <span
            className="pulse-dot size-1.5 rounded-full bg-accent motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-accent">
            Trending
          </span>
        </div>

        {/* Divider */}
        <div className="h-3.5 w-px shrink-0 bg-line-dark" aria-hidden="true" />

        {/* Ticker container — overflow hidden clips the moving track */}
        <div
          className={[
            "ticker-viewport relative min-w-0 flex-1 overflow-hidden",
            paused ? "is-paused" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <ul
            className={["ticker-track", paused ? "is-paused" : ""]
              .filter(Boolean)
              .join(" ")}
            aria-label="Trending article headlines"
            style={{}}>
            {items.map((article, idx) => (
              <li
                key={`${article.id}-${idx}`}
                aria-hidden={idx >= articles.length ? true : undefined}
                className="flex shrink-0 w-full items-center"
              >
                <Link
                  href={`/news/${article.slug}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: 0,
                    margin: 0,
                  }}
                  className="nav-link-transition overflow-hidden block text-[0.78rem] font-medium text-charcoal hover:text-midnight focus-ring"
                  tabIndex={idx < articles.length ? 0 : -1}
                >
                  <span className="relative block text-[0.78rem] font-medium text-charcoal overflow-hidden"
                    style={{whiteSpace: "nowrap"}}
                  >
                    {article.title}
                  </span>
                </Link>
                <span className="text-[0.65rem] text-line-dark" aria-hidden="true">
                  ·
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pause / play control */}
        <button
          type="button"
          onClick={() => setUserPaused((value) => !value)}
          disabled={reduceMotion}
          aria-pressed={paused}
          aria-label={
            paused ? "Resume trending headlines" : "Pause trending headlines"
          }
          title={
            reduceMotion
              ? "Motion is reduced by your system settings"
              : paused
                ? "Resume trending headlines"
                : "Pause trending headlines"
          }
          className="nav-link-transition inline-flex size-7 shrink-0 items-center justify-center rounded-full text-slate-muted hover:bg-mist hover:text-midnight focus-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          {paused ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="size-3"
            >
              <path d="M5 3.5v9l7-4.5-7-4.5Z" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="size-3"
            >
              <rect x="4" y="3" width="2.5" height="10" rx="0.5" />
              <rect x="9.5" y="3" width="2.5" height="10" rx="0.5" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
