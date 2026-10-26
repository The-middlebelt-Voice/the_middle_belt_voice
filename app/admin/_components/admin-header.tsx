"use client";

import Link from "next/link";
import type { Socket } from "socket.io-client";
import type { AdminSessionData } from "@/lib/admin-api";
import { NotificationBell } from "./notification-bell";

interface AdminHeaderProps {
  session: AdminSessionData;
  socket: Socket | null;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

export function AdminHeader({
  session,
  socket,
  onSignOut,
  isSigningOut = false,
}: AdminHeaderProps) {
  const { permissions } = session;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link
          href="/admin"
          className="flex-shrink-0 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          The Middle Belt Voice
        </Link>

        {/* Nav links */}
        <nav
          aria-label="Administration navigation"
          className="hidden items-center gap-1 sm:flex"
        >
          <Link
            href="/admin/content/articles"
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Articles
          </Link>
          <Link
            href="/admin/content/categories"
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Categories
          </Link>
          <Link
            href="/admin/content/magazines"
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Magazines
          </Link>
          {permissions.includes("comments:moderate") ? (
            <Link
              href="/admin/comments"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Comments
            </Link>
          ) : null}
          {permissions.includes("messages:manage") ? (
            <Link
              href="/admin/messages"
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Messages
            </Link>
          ) : null}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right side: notification bell + user info + sign out */}
        <div className="flex items-center gap-2">
          <NotificationBell socket={socket} />

          <span className="hidden text-sm text-stone-500 sm:block">
            {session.user.displayName}
          </span>

          <button
            type="button"
            onClick={onSignOut}
            disabled={isSigningOut}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:text-stone-400"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
