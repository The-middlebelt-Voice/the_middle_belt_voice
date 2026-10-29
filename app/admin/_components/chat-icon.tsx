"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/admin-api";

export function ChatIcon({ variant = "header" }: { variant?: "header" | "sidebar" }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;

    adminApi
      .listConversations({ limit: 100, offset: 0 })
      .then(({ data }) => {
        if (!active) return;
        const total = data.reduce((sum, conversation) => {
          return sum + (conversation.unreadCount || 0);
        }, 0);
        setUnreadCount(total);
      })
      .catch((error: unknown) => {
        if (error instanceof AdminApiError && error.status === 401) {
          return;
        }
        // ignore other errors
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Link
      href="/admin/messages"
      title="Messages"
      aria-label="Messages"
      className={[
        "btn-transition relative inline-flex size-9 items-center justify-center rounded focus-ring",
        variant === "sidebar"
          ? "text-white/60 hover:bg-white/10 hover:text-white"
          : "text-slate-muted hover:bg-mist hover:text-midnight",
      ].join(" ")}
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
        <path d="M3 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V5z" />
      </svg>
      {unreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
