"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Socket } from "socket.io-client";
import type { AdminSessionData } from "@/lib/admin-api";
import { NotificationBell } from "./notification-bell";


interface AdminHeaderProps {
  session: AdminSessionData;
  socket: Socket | null;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

// ADDED: type so `permission` is recognised as an optional field
type AdminNavLink = {
  href: string;
  label: string;
  permission?: string;
};

// CHANGED: added the `: AdminNavLink[]` annotation
const adminNavLinks: AdminNavLink[] = [
  { href: "/admin/content/articles", label: "Articles" },
  { href: "/admin/content/categories", label: "Categories" },
  { href: "/admin/content/magazines", label: "Magazines" },
  { href: "/admin/notifications", label: "Notifications" },
];

export function AdminHeader({
  session,
  socket,
  onSignOut,
  isSigningOut = false,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const { permissions } = session;

  return (
    <header className="animate-fade-down sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur shadow-[0_1px_0_rgb(20_36_58/0.06)] supports-[backdrop-filter]:bg-white/90">
      <div className="h-0.5 bg-gold" aria-hidden="true" />
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-0 sm:px-6">
        {/* Brand */}
        <Link
          href="/admin"
          className="btn-transition flex-shrink-0 flex items-center gap-2 rounded py-3.5 text-midnight focus-ring"
        >
          <span
            className="grid size-7 shrink-0 place-items-center border border-gold/60 bg-midnight text-[0.5rem] font-bold tracking-[0.14em] text-white"
            aria-hidden="true"
          >
            MBV
          </span>
          <span className="hidden font-editorial text-sm font-semibold text-midnight sm:block">
            Administration
          </span>
        </Link>

        {/* Separator */}
        <div className="h-5 w-px shrink-0 bg-line" aria-hidden="true" />

        {/* Nav links */}
        {/* <nav
          aria-label="Administration navigation"
          className="flex flex-1 items-center gap-0.5 overflow-x-auto"
        >
          {adminNavLinks.map((link) => {
            // Check permission if required
            if (
              link.permission &&
              !permissions.includes(link.permission)
            ) {
              return null;
            } */}

            

            <nav
  aria-label="Administration navigation"
  className="flex flex-1 items-center gap-0.5 overflow-x-auto"
>
  {adminNavLinks.map((link) => {
    // Check permission if required
    if (link.permission && !permissions.includes(link.permission)) {
      return null;
    }

            const isActive =
              pathname === link.href ||
              pathname.startsWith(link.href + "/");

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "nav-indicator tab-transition shrink-0 rounded px-2.5 py-2 text-xs font-semibold uppercase tracking-wide",
                  "focus-ring",
                  isActive
                    ? "bg-midnight/6 text-midnight"
                    : "text-slate-muted hover:bg-mist hover:text-midnight",
                ].join(" ")}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell socket={socket} />

          {/* View public site */}
          <Link
            href="/"
            target="_blank"
            rel="noopener"
            title="View public site"
            className="btn-transition hidden size-9 items-center justify-center rounded text-slate-muted hover:bg-mist hover:text-midnight sm:inline-flex focus-ring"
            aria-label="View public site"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M10 3H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6M13 3h4v4M9 11l8-8" />
            </svg>
          </Link>

          <span className="hidden text-xs text-slate-muted sm:block">
            {session.user.displayName}
          </span>

          <button
            type="button"
            onClick={onSignOut}
            disabled={isSigningOut}
            className="btn-transition rounded px-2.5 py-2 text-xs font-semibold text-slate-muted hover:bg-mist hover:text-midnight disabled:cursor-not-allowed disabled:opacity-50 focus-ring"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}