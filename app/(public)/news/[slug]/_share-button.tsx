"use client";

import { useState } from "react";
import { buildShareUrl } from "@/lib/url";
import { PUBLIC_API_BASE } from "@/lib/api-url";
import { Share2 } from "lucide-react";

type ShareContentType = "article" | "magazine";

interface ShareButtonProps {
  url?: string;
  title: string;
  contentType?: ShareContentType;
  articleId?: string;
  magazineId?: string;
}

export function ShareButton({
  url,
  title,
  contentType = "article",
  articleId,
  magazineId,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const contentId = contentType === "article" ? articleId : magazineId;

  async function trackShare(platform?: string) {
    if (!contentId) return;

    try {
      await fetch(`${PUBLIC_API_BASE}/analytics/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType,
          ...(contentType === "article"
            ? { articleId: contentId }
            : { magazineId: contentId }),
          platform: platform ?? "web-share",
          referrer:
            typeof document !== "undefined" ? document.referrer : undefined,
        }),
        keepalive: true,
      });
    } catch {
      // Sharing must succeed even when telemetry does not.
    }
  }

  async function handleShare() {
    if (isSharing) return;
    const shareUrl = buildShareUrl(
      url ?? (typeof window !== "undefined" ? window.location.href : ""),
    );

    if (typeof navigator !== "undefined" && "share" in navigator) {
      setIsSharing(true);
      try {
        await navigator.share({ title, url: shareUrl });
        void trackShare("web-share");
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          // The reader cancelled the native share sheet.
        } else {
          await handleCopy(shareUrl);
        }
      } finally {
        setIsSharing(false);
      }
      return;
    }

    await handleCopy(shareUrl);
  }

  async function handleCopy(shareUrl: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      } else if (typeof document !== "undefined") {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      void trackShare("copy-link");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      disabled={isSharing}
      className="btn-transition inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-midnight hover:bg-mist disabled:opacity-50 focus-ring"
      aria-label={`Share ${contentType}`}
    >
      <Share2 className="h-4 w-4" />
      {copied
        ? `${contentType === "magazine" ? "Magazine" : "Article"} link copied!`
        : "Share"}
    </button>
  );
}
