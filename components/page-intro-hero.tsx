"use client";

import type { ReactNode } from "react";
import { HeroCarousel } from "./home/hero-carousel";
import { FadeIn } from "./ui/fade-in";

type PageIntroHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export function PageIntroHero({
  eyebrow,
  title,
  description,
  children,
}: PageIntroHeroProps) {
  return (
    <header className="relative overflow-hidden border-b border-white/10">
      <HeroCarousel />
      <div className="relative mx-auto flex min-h-[50vh] w-full max-w-7xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-4xl">
          <FadeIn delay={100}>
            <div className="flex items-center justify-center gap-3">
              <div className="h-0.5 w-8 bg-gold" aria-hidden="true" />
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gold">
                {eyebrow}
              </p>
            </div>
          </FadeIn>
          <FadeIn delay={250}>
            <h1 className="mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              {title}
            </h1>
          </FadeIn>
          <FadeIn delay={400}>
            <p className="mx-auto mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-white/80">
              {description}
            </p>
          </FadeIn>
          {children ? (
            <FadeIn delay={550}>
              <div className="mt-8">{children}</div>
            </FadeIn>
          ) : null}
        </div>
      </div>
    </header>
  );
}
