"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/admin-api";

export function MessageIcon() {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    adminApi
      .listConversations({ limit: 50 })
      .then(({ data }) => {
        if (!active) return;
        const count = data.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);
        setUnreadCount(count);
      })
      .catch((err) => {
        if (err instanceof AdminApiError && err.status === 401) return;
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Link
      href="/admin/messages"
      title="Messages"
      className="relative btn-transition hidden size-9 items-center justify-center rounded text-slate-muted hover:bg-mist hover:text-midnight sm:inline-flex focus-ring"
      aria-label="Messages"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
      {unreadCount > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f21f26] px-1 text-[0.6rem] font-semibold text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
