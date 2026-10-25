"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { isActivePath } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };

    desktopQuery.addEventListener("change", closeOnDesktop);

    return () => {
      desktopQuery.removeEventListener("change", closeOnDesktop);
    };
  }, []);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="mobile-navigation"
        className="inline-flex size-11 items-center justify-center rounded-full border border-midnight/15 text-midnight transition-colors hover:bg-mist active:bg-line/60"
      >
        <span className="sr-only">Open menu</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-5"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <Dialog
        id="mobile-navigation"
        open={open}
        onDismiss={() => setOpen(false)}
        title="Explore"
        closeLabel="Close menu"
      >
        <nav aria-label="Mobile primary navigation">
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
                      "flex min-h-12 items-center justify-between gap-4 rounded-lg px-3 text-base font-semibold transition-colors",
                      active
                        ? "bg-mist text-midnight"
                        : "text-slate-muted hover:bg-mist hover:text-midnight",
                    ].join(" ")}
                  >
                    {item.label}
                    {active ? (
                      <span
                        className="size-2 rounded-full bg-gold"
                        aria-hidden="true"
                      />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-8 border-t border-line pt-6">
          <p className="font-editorial text-lg font-semibold text-midnight">
            {siteConfig.name}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-muted">
            {siteConfig.description}
          </p>
        </div>
      </Dialog>
    </div>
  );
}
