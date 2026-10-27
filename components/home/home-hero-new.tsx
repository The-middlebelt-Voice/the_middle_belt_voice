"use client";

import Link from "next/link";
import { HeroCarousel } from "./hero-carousel";

export function HomeHeroNew() {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="relative overflow-hidden border-b border-white/10"
    >
      <HeroCarousel />
      <div className="relative mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <div className="max-w-4xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
            The Middle Belt Voice
          </p>
          <h1
            id="home-hero-heading"
            className="mt-4 font-editorial text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl"
          >
            Breaking News & Timely Updates
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">
            Stay informed with the latest headlines, expert analysis, and
            real-time updates from Nigeria&apos;s Middle Belt and beyond.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/news"
              className="inline-flex items-center gap-2 rounded bg-[#f21f26] px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white transition hover:opacity-90 focus-ring"
            >
              Read Latest News
            </Link>
            <Link
              href="/subscribe"
              className="inline-flex items-center gap-2 rounded border border-white/40 px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white transition hover:bg-white/10 focus-ring"
            >
              Subscribe
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
