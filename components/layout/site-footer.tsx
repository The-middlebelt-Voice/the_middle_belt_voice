import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t-4 border-gold bg-midnight text-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-md">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-3 text-white"
            >
              <span
                className="grid size-10 shrink-0 place-items-center border border-gold/70 bg-white/5 text-[0.62rem] font-bold tracking-widest text-gold-soft"
                aria-hidden="true"
              >
                MBV
              </span>
              <span className="font-editorial text-xl font-semibold leading-none">
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-5 text-sm leading-relaxed text-white/70">
              {siteConfig.description}
            </p>
            <p className="mt-5 text-xs leading-relaxed text-white/55">
              Editorial policy, corrections, privacy, and terms pages will be
              published after their content is approved.
            </p>
          </div>

          {siteConfig.footerNavigation.map((group) => (
            <nav key={group.title} aria-label={`${group.title} links`}>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-soft">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-10 items-center text-sm text-white/75 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {siteConfig.name}. All rights reserved.</p>
          <p>A digital publication for Nigeria&apos;s Middle Belt.</p>
        </div>
      </div>
    </footer>
  );
}
