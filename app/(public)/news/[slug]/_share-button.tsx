"use client";

import { useState } from "react";
import { buildShareUrl } from "@/lib/url";
import { Share2 } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

interface ShareButtonProps {
  url?: string;
  title: string;
  articleId?: string;
}

export function ShareButton({ url, title, articleId }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  async function trackShare(platform?: string) {
    if (!articleId) return;
    try {
      await fetch(`${API_BASE}/analytics/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType: "article",
          articleId,
          platform: platform ?? "web-share",
          referrer: typeof document !== "undefined" ? document.referrer : undefined,
        }),
        keepalive: true,
      });
    } catch {
      // ignore
    }
  }

  async function handleShare() {
    if (isSharing) return;
    const shareUrl = buildShareUrl(url ?? (typeof window !== "undefined" ? window.location.href : ""));

    if (typeof navigator !== "undefined" && "share" in navigator) {
      setIsSharing(true);
      try {
        await (navigator as any).share({ title, url: shareUrl });
        void trackShare("web-share");
      } catch (error: any) {
        if (error?.name === "AbortError") {
          // cancelled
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
      className="btn-transition inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-midnight hover:bg-mist disabled:opacity-50"
      aria-label="Share article"
    >
      <Share2 className="h-4 w-4" />
      {copied ? "Article link copied!" : "Share"}
    </button>
  );
}
