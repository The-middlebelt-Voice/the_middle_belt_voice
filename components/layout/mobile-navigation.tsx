"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { isActivePath } from "@/lib/navigation";
import { siteConfig } from "@/lib/site";

/**
 * Mobile navigation drawer.
 * §7: Reveal smoothly with translate-x transition, clear open/closed states,
 * aria-expanded, keyboard Escape, focus management, backdrop fade.
 * §21: motion-reduce disables transitions.
 */
export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  // Move focus into the drawer, then restore it to the trigger on close.
  useEffect(() => {
    if (!open) return;

    const trigger = triggerRef.current;
    closeRef.current?.focus();

    return () => {
      if (!window.matchMedia("(min-width: 64rem)").matches) {
        trigger?.focus();
      }
    };
  }, [open]);

  // Keep keyboard focus inside the open modal drawer.
  function handleDrawerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;

    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );

    if (!focusable || focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close when viewport widens past the lg breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div className="lg:hidden">
      {/* Hamburger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-haspopup="dialog"
        aria-label="Open navigation menu"
        className="inline-flex size-10 items-center justify-center rounded nav-link-transition text-white/70 hover:bg-white/10 hover:text-white focus-ring"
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

      {/*
       * Backdrop — fade-in 200 ms (within 160–220 ms dropdown range §4).
       * pointer-events-none when closed so it doesn't block interaction.
       */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={[
          "fixed inset-0 z-40 bg-midnight-deep/65 backdrop-blur-sm",
          "transition-opacity duration-200 motion-reduce:transition-none",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      {/*
       * Drawer panel — slide in from right.
       * §7: "reveal it smoothly", aria-modal, aria-label.
       * translate-x transition 320 ms ease-enter (--motion-slow).
       */}
      <div
        id="mobile-nav-drawer"
        ref={drawerRef}
        role="dialog"
        aria-label="Navigation menu"
        aria-modal="true"
        aria-hidden={!open}
        inert={!open}
        onKeyDown={handleDrawerKeyDown}
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-[min(88vw,22rem)] flex-col bg-midnight text-white shadow-2xl",
          "transition-transform duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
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
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex size-10 items-center justify-center rounded nav-link-transition text-white/60 hover:bg-white/10 hover:text-white focus-ring"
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
          <ul className="space-y-0.5">
            {siteConfig.navigation.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "flex min-h-12 items-center justify-between gap-4 rounded-lg px-4 text-base font-medium",
                      "nav-link-transition",
                      active
                        ? "bg-white/10 text-white"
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
              className="flex min-h-12 items-center justify-center rounded-lg border border-gold/50 bg-gold/10 px-4 text-sm font-semibold uppercase tracking-widest text-gold btn-transition hover:bg-gold/20 hover:border-gold/70"
            >
              Subscribe to updates
            </Link>
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-5">
          <p className="text-xs leading-relaxed text-white/40">
            {siteConfig.description}
          </p>
        </div>
      </div>
    </div>
  );
}
