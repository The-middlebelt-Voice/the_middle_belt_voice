"use client";

import { useEffect, useRef } from "react";
import { PUBLIC_API_BASE } from "@/lib/api-url";

export function ViewTracker({ magazineId }: { magazineId: string }) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;

    fetch(`${PUBLIC_API_BASE}/analytics/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: "magazine",
        magazineId,
        referrer:
          typeof document !== "undefined" ? document.referrer : undefined,
      }),
      keepalive: true,
    }).catch(() => {
      // Analytics must never interfere with reading.
    });
  }, [magazineId]);

  return null;
}
