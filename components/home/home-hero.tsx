"use client";

import Link from "next/link";
import Image from "next/image";

function WaveformDecoration() {
  return (
    <div className="flex items-center gap-2">
      <svg
        aria-hidden="true"
        viewBox="0 0 36 20"
        fill="none"
        className="h-6 w-9 text-[#f21f26]"
      >
        <rect x="0" y="8" width="3" height="4" rx="1.5" fill="currentColor" />
        <rect x="6" y="6" width="3" height="8" rx="1.5" fill="currentColor" />
        <rect x="12" y="4" width="3" height="12" rx="1.5" fill="currentColor" />
        <rect x="18" y="7" width="3" height="6" rx="1.5" fill="currentColor" />
        <rect x="24" y="5" width="3" height="10" rx="1.5" fill="currentColor" />
        <rect x="30" y="8" width="3" height="4" rx="1.5" fill="currentColor" />
      </svg>
      <div className="h-[2px] w-16 bg-[#f21f26]" aria-hidden="true" />
    </div>
  );
}

export function HomeHero() {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="border-b border-[#dde2e9] bg-white"
    >
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 lg:grid-cols-[49%_51%]">
        {/* Left: Editorial Introduction */}
        <div className="relative flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-12 lg:py-16 xl:px-16 xl:py-20">
          {/* Subtle world map texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 400'%3E%3Cpath d='M100 150 Q150 100 200 150 T300 150 T400 150 T500 150 T600 150' stroke='%23061225' stroke-width='1' fill='none'/%3E%3Cpath d='M50 200 Q150 180 250 200 T450 200 T650 200' stroke='%23061225' stroke-width='1' fill='none'/%3E%3Ccircle cx='150' cy='150' r='2' fill='%23061225'/%3E%3Ccircle cx='300' cy='150' r='2' fill='%23061225'/%3E%3Ccircle cx='450' cy='200' r='2' fill='%23061225'/%3E%3C/svg%3E\")",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="relative z-10 max-w-xl">
            <h1
              id="home-hero-heading"
              className="animate-fade-up font-serif text-4xl font-bold leading-tight text-[#10202f] sm:text-5xl lg:text-4xl xl:text-6xl"
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
            >
              Breaking News &<br />
              Timely Updates
            </h1>
            <div className="animate-fade-up animation-delay-75 mt-6">
              <WaveformDecoration />
            </div>
            <p className="animate-fade-up animation-delay-100 mt-6 max-w-lg text-lg leading-relaxed text-[#45515f] sm:text-xl">
              Stay informed with the latest headlines, expert analysis, and
              real-time updates from around the globe.
            </p>
            <div className="animate-fade-up animation-delay-150 mt-8">
              <Link
                href="/news"
                className="group/cta btn-transition inline-flex items-center gap-2 rounded bg-[#f21f26] px-8 py-3 text-base font-semibold text-white hover:opacity-90 focus-ring"
              >
                Read Latest News
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="size-4 transition-transform duration-150 ease-out group-hover/cta:translate-x-0.5 motion-reduce:transform-none"
                >
                  <path
                    fillRule="evenodd"
                    d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Studio Recording Microphone Image */}
        <div className="group relative min-h-[320px] overflow-hidden sm:min-h-[400px] lg:min-h-full">
          <Image
            src="/images/studio-microphone.jpg"
            alt="Professional studio recording microphone with red lighting in a broadcast environment"
            fill
            priority
            className="object-cover object-center transition-transform duration-[var(--motion-slow)] ease-[var(--motion-ease-enter)] motion-reduce:transform-none group-hover:scale-[1.02]"
            sizes="(max-width: 1024px) 100vw, 51vw"
          />
        </div>
      </div>
    </section>
  );
}
