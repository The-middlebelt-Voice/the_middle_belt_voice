"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { isActivePath } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="h-1 bg-gold" aria-hidden="true" />
      <div className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-3 text-midnight"
        >
          <span
            className="grid size-10 shrink-0 place-items-center border border-gold/60 bg-midnight text-[0.62rem] font-bold tracking-[0.14em] text-white"
            aria-hidden="true"
          >
            MBV
          </span>
          <span className="font-editorial text-lg font-semibold leading-none sm:text-xl">
            {siteConfig.name}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {siteConfig.navigation.map((item) => {
            const active = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "relative min-h-11 rounded-md px-3 py-3 text-xs font-semibold uppercase tracking-widest transition-colors",
                  "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-gold after:transition-opacity",
                  active
                    ? "text-midnight after:opacity-100"
                    : "text-slate-muted after:opacity-0 hover:text-midnight hover:after:opacity-40",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <MobileNavigation />
      </div>
    </header>
  );
}
