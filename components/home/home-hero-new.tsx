"use client";

import Link from "next/link";
import { HeroCarousel } from "./hero-carousel";
import { FadeIn } from "../ui/fade-in";

export function HomeHeroNew() {
  return (
    <section className="relative overflow-hidden min-h-[500px] border-b-0 bg-midnight">
      <HeroCarousel isHomepage={true} />
      <div className="relative mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-4xl">
          <FadeIn delay={150}>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-gold">
              The Middle Belt Voice
            </p>
          </FadeIn>
          <FadeIn delay={300}>
            <h1 className="mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              Reporting from Nigeria&apos;s Middle Belt
            </h1>
          </FadeIn>
          <FadeIn delay={450}>
            <p className="mx-auto mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-white/80">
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