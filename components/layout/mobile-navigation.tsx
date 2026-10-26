"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isActivePath } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on desktop breakpoint
  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeOnDesktop);
  }, []);

  // Lock body scroll when open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  return (
    <div className="lg:hidden">
      {/* Hamburger button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open navigation menu"
        className="inline-flex size-10 items-center justify-center rounded text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-ring"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-5"
        >
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      </button>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-midnight-deep/70 backdrop-blur-sm"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Drawer panel */}
      <div
        role="dialog"
        aria-label="Navigation menu"
        aria-modal="true"
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-[min(88vw,22rem)] flex-col bg-midnight text-white",
          "transition-transform duration-300 motion-reduce:transition-none",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="font-editorial text-xl font-semibold text-white focus-ring rounded"
          >
            {siteConfig.name}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex size-10 items-center justify-center rounded text-white/60 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="size-5"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {/* Nav links */}
        <nav
          aria-label="Mobile primary navigation"
          className="flex-1 overflow-y-auto px-4 py-5"
        >
          <ul className="space-y-1">
            {siteConfig.navigation.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "flex min-h-12 items-center justify-between gap-4 rounded-lg px-4 text-base font-medium transition-colors duration-150",
                      active
                        ? "bg-white/12 text-white"
                        : "text-white/70 hover:bg-white/8 hover:text-white",
                    ].join(" ")}
                  >
                    {item.label}
                    {active && (
                      <span
                        className="size-1.5 rounded-full bg-gold"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Subscribe CTA */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <Link
              href="/subscribe"
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center justify-center rounded-lg border border-gold/50 bg-gold/10 px-4 text-sm font-semibold uppercase tracking-widest text-gold transition-all duration-150 hover:bg-gold/20"
            >
              Subscribe to updates
            </Link>
          </div>
        </nav>

        {/* Panel footer */}
        <div className="border-t border-white/10 px-5 py-5">
          <p className="text-xs leading-relaxed text-white/40">
            {siteConfig.description}
          </p>
        </div>
      </div>
    </div>
  );
}
