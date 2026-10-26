import Link from "next/link";
import { siteConfig } from "@/lib/site";

// The year is set at build time; update this when deploying in a new year.
const COPYRIGHT_YEAR = 2024;

export function SiteFooter() {

  return (
    <footer className="border-t border-white/5 bg-midnight text-white">
      {/* Top gold bar */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent opacity-60" />

      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          {/* Brand column */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-white focus-ring rounded"
            >
              <span
                className="grid size-9 shrink-0 place-items-center border border-gold/40 bg-gold/10 text-[0.58rem] font-bold tracking-[0.14em] text-gold"
                aria-hidden="true"
              >
                MBV
              </span>
              <span className="font-editorial text-lg font-semibold leading-none text-white">
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
              {siteConfig.description}
            </p>
            {/* Subscribe CTA */}
            <Link
              href="/subscribe"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gold transition-all duration-150 hover:bg-gold/20 hover:border-gold/70"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-3.5 shrink-0"
              >
                <path d="M3 4a2 2 0 0 0-2 2v.5l9 5.25 9-5.25V6a2 2 0 0 0-2-2H3ZM19 8.75l-8.5 4.958a1 1 0 0 1-1 0L1 8.75V14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.75Z" />
              </svg>
              Get updates
            </Link>
            <p className="mt-6 text-xs leading-relaxed text-white/40">
              Editorial policy, corrections, privacy, and terms pages will be
              published after their content is approved.
            </p>
          </div>

          {/* Footer nav groups */}
          {siteConfig.footerNavigation.map((group) => (
            <nav key={group.title} aria-label={`${group.title} links`}>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-gold/80">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-9 items-center text-sm text-white/60 transition-colors duration-150 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col gap-3 border-t border-white/8 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {COPYRIGHT_YEAR} {siteConfig.name}. All rights reserved.
          </p>
          <p>A digital publication for Nigeria&apos;s Middle Belt.</p>
        </div>
      </div>
    </footer>
  );
}
