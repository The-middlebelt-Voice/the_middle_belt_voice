"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isActivePath } from "@/lib/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/categories?category=politics", label: "Politics" },
  { href: "/categories?category=business", label: "Business" },
  { href: "/categories?category=technology", label: "Technology" },
  { href: "/categories?category=world", label: "World" },
  { href: "/categories?category=opinion", label: "Opinion" },
  { href: "/categories?category=lifestyle", label: "Lifestyle" },
  { href: "/categories?category=videos", label: "Videos" },
];

function WaveformIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 18"
      fill="currentColor"
      className={className}
    >
      <rect x="0" y="7" width="2" height="4" rx="1" />
      <rect x="4" y="5" width="2" height="8" rx="1" />
      <rect x="8" y="3" width="2" height="12" rx="1" />
      <rect x="12" y="6" width="2" height="6" rx="1" />
      <rect x="16" y="4" width="2" height="10" rx="1" />
      <rect x="20" y="7" width="2" height="4" rx="1" />
      <rect x="24" y="5" width="2" height="8" rx="1" />
    </svg>
  );
}

export function MobileNavigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-label="Open navigation menu"
        className="inline-flex size-10 items-center justify-center text-white/90 transition-colors duration-150 hover:text-white focus-ring"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-6"
        >
          <line x1="4" x2="20" y1="7" y2="7" />
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="17" y2="17" />
        </svg>
      </button>

      <div
        className={[
          "fixed inset-0 z-50 bg-black/70 transition-opacity duration-200 motion-reduce:transition-none",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        ].join(" ")}
        aria-hidden="true"
        onClick={() => setOpen(false)}
      />

      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-label="Navigation menu"
        aria-modal="true"
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-[min(88vw,24rem)] flex-col bg-[#061725] text-white",
          "transition-transform duration-200 motion-reduce:transition-none",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-2.5 focus-ring rounded"
          >
            <WaveformIcon className="size-6 text-[#f21f26]" />
            <span className="text-lg font-semibold">
              The Middle Belt{" "}
              <span className="text-[#f21f26]">Voice</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex size-10 items-center justify-center text-white/90 transition-colors duration-150 hover:text-white focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="size-6"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <nav
          aria-label="Mobile primary navigation"
          className="flex-1 overflow-y-auto px-5 py-4"
        >
          <ul className="space-y-1">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "flex min-h-11 items-center rounded px-2 text-base font-medium transition-colors duration-150",
                      active ? "text-white" : "text-white/90 hover:text-white",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-6">
            <Link
              href="/search"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded px-2 text-base font-medium text-white/90 transition-colors duration-150 hover:text-white"
            >
              Search
            </Link>
            <Link
              href="/subscribe"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-center rounded bg-[#f21f26] px-4 text-base font-semibold text-white transition-opacity duration-150 hover:opacity-90"
            >
              Subscribe
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
