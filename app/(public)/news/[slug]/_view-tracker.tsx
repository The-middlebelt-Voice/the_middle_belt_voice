"use client";

import { useEffect, useRef } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

export function ViewTracker({ articleId }: { articleId: string }) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;

    const url = `${API_BASE}/analytics/track`;
    const payload = JSON.stringify({
      contentType: "article",
      articleId,
      referrer: typeof document !== "undefined" ? document.referrer : undefined,
    });

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      try {
        navigator.sendBeacon(url, blob);
        return;
      } catch {
        // fall through to fetch
      }
    }

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // ignore tracking errors
    });
  }, [articleId]);

  return null;
}
