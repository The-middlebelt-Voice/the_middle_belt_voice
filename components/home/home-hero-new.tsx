"use client";

import Link from "next/link";
import { HeroCarousel } from "./hero-carousel";
import { FadeIn } from "../ui/fade-in";

export function HomeHeroNew() {
  return (
    <section className="relative overflow-hidden border-b-0">
      <HeroCarousel />
      <div className="relative mx-auto flex min-h-[80vh] w-full max-w-7xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="max-w-5xl">
          <FadeIn delay={150}>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-gold">
              The Middle Belt Voice
            </p>
          </FadeIn>
          <FadeIn delay={300}>
            <h1 className="mt-6 text-balance font-editorial text-5xl font-semibold leading-[1.02] text-white sm:text-6xl lg:text-7xl xl:text-8xl">
              Reporting from Nigeria&apos;s Middle Belt
            </h1>
          </FadeIn>
          <FadeIn delay={450}>
            <p className="mx-auto mt-6 max-w-3xl text-pretty text-lg leading-relaxed text-white/80 sm:text-xl">
              Political news, public affairs, analysis and digital magazines
              focused on the people, places and issues shaping the region.
            </p>
          </FadeIn>
          <FadeIn delay={600}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/news"
                className="btn-transition inline-flex items-center gap-2 rounded bg-[#f21f26] px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:opacity-90 focus-ring"
              >
                Latest News
              </Link>
              <Link
                href="/magazines"
                className="btn-transition inline-flex items-center gap-2 rounded border border-white/60 bg-transparent px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-white/10 focus-ring"
              >
                Read Magazines
              </Link>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
