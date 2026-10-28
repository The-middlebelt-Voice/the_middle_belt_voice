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
              className="btn-transition mt-6 inline-flex items-center gap-2 rounded bg-[#f21f26] px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              Subscribe
            </Link>
            <p className="mt-6 text-xs leading-relaxed text-white/40">
              Editorial policy, corrections, privacy, and terms pages will be
              published after their content is approved.
            </p>
          </div>

          {/* Footer nav groups */}
          {siteConfig.footerNavigation.map((group) => (
            <nav key={group.title} aria-label={`${group.title} links`}>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-white/60">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="nav-link-transition inline-flex min-h-9 items-center rounded text-sm text-white/60 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label="Policies links">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-white/60">
              Policies
            </h2>
            <ul className="mt-4 space-y-1">
              {[
                { href: "/editorial-policy", label: "Editorial Policy" },
                { href: "/corrections", label: "Corrections" },
                { href: "/privacy", label: "Privacy" },
                { href: "/terms", label: "Terms of Use" },
                { href: "/content-report", label: "Content Report" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="nav-link-transition inline-flex min-h-9 items-center rounded text-sm text-white/60 hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-white/8 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p>
              &copy; {COPYRIGHT_YEAR} {siteConfig.name}. All rights reserved.
            </p>
            <p>A digital publication for Nigeria&apos;s Middle Belt.</p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="text-white/60 transition hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.891h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
              </svg>
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X (Twitter)"
              className="text-white/60 transition hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="text-white/60 transition hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm4.75-2.75a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
