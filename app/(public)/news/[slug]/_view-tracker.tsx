"use client";

import { useEffect, useRef } from "react";
import { PUBLIC_API_BASE } from "@/lib/api-url";

export function ViewTracker({ articleId }: { articleId: string }) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;

    fetch(`${PUBLIC_API_BASE}/analytics/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: "article",
        articleId,
        referrer:
          typeof document !== "undefined" ? document.referrer : undefined,
      }),
      keepalive: true,
    }).catch(() => {
      // Analytics must never interfere with reading.
    });
  }, [articleId]);

  return null;
}
