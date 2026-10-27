"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { isActivePath } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 bg-midnight shadow-[0_1px_0_rgb(255_255_255/0.08)]">
      {/* Gold accent bar */}
      <div className="h-0.5 bg-gold" aria-hidden="true" />

      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Logo / wordmark */}
        <Link
          href="/"
          className="group inline-flex min-h-11 shrink-0 items-center gap-2.5 text-white focus-ring rounded"
        >
          <span
            className="grid size-9 shrink-0 place-items-center border border-gold/50 bg-gold/10 text-[0.58rem] font-bold tracking-[0.14em] text-gold transition-colors duration-150 group-hover:bg-gold/20"
            aria-hidden="true"
          >
            MBV
          </span>
          <span className="font-editorial text-base font-semibold leading-tight text-white sm:text-lg">
            {siteConfig.shortName}{" "}
            <span className="hidden sm:inline text-white/80 font-normal">
              | The Middle Belt Voice
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {siteConfig.navigation.map((item) => {
            const active = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "nav-indicator relative inline-flex min-h-11 items-center rounded px-3 py-2",
                  "text-xs font-semibold uppercase tracking-widest",
                  "transition-colors duration-150",
                  active
                    ? "text-white bg-white/10"
                    : "text-white/70 hover:text-white hover:bg-white/8",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Search link for desktop */}
          <Link
            href="/search"
            aria-label="Search"
            className="hidden lg:inline-flex size-10 items-center justify-center rounded text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-[18px]"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16.5 16.5 4 4" />
            </svg>
          </Link>

          {/* Subscribe link */}
          <Link
            href="/subscribe"
            className="hidden lg:inline-flex min-h-9 items-center rounded-full border border-gold/50 bg-gold/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold transition-all duration-150 hover:bg-gold/20 hover:border-gold/80 focus-ring"
          >
            Subscribe
          </Link>

          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
