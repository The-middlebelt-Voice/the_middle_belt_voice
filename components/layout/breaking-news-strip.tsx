"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicArticle } from "@/lib/api";

interface BreakingNewsStripProps {
  articles: PublicArticle[];
}

const REFRESH_MS = 5 * 60 * 1000;

export function BreakingNewsStrip({ articles }: BreakingNewsStripProps) {
  const router = useRouter();
  const [userPaused, setUserPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Re-fetch trending articles every 5 minutes without a full reload
  useEffect(() => {
    const id = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(id);
  }, [router]);

  if (articles.length === 0) return null;

  const items = [...articles, ...articles];
  const paused = userPaused || reduceMotion;

  return (
    <div
      role="region"
      aria-label="Trending headlines"
      className="w-full border-b border-line-dark bg-white"
    >
      <div className="flex h-10 w-full items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-2">
          <span
            className="pulse-dot size-1.5 rounded-full bg-accent motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-accent">
            Trending
          </span>
        </div>

        <div className="h-3.5 w-px shrink-0 bg-line-dark" aria-hidden="true" />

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
            style={{
              animationDuration: `${Math.max(30, articles.length * 8)}s`,
            }}
          >
            {items.map((article, idx) => (
              <li
                key={`${article.id}-${idx}`}
                aria-hidden={idx >= articles.length ? true : undefined}
                className="flex shrink-0 items-center gap-6 pr-6"
              >
                <Link
                  href={`/news/${article.slug}`}
                  className="nav-link-transition whitespace-nowrap text-[0.78rem] font-medium text-charcoal hover:text-midnight focus-ring"
                  tabIndex={idx < articles.length ? 0 : -1}
                >
                  {article.title}
                </Link>
                <span className="text-[0.65rem] text-line-dark" aria-hidden="true">
                  ·
                </span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => setUserPaused((value) => !value)}
          disabled={reduceMotion}
          aria-pressed={paused}
          aria-label={paused ? "Resume trending headlines" : "Pause trending headlines"}
          title={
            reduceMotion
              ? "Motion is reduced by your system settings"
              : paused
                ? "Resume trending headlines"
                : "Pause trending headlines"
          }
          className="nav-link-transition ml-auto inline-flex size-7 shrink-0 items-center justify-center rounded-full text-slate-muted hover:bg-mist hover:text-midnight focus-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          {paused ? (
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-3">
              <path d="M5 3.5v9l7-4.5-7-4.5Z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-3">
              <rect x="4" y="3" width="2.5" height="10" rx="0.5" />
              <rect x="9.5" y="3" width="2.5" height="10" rx="0.5" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
