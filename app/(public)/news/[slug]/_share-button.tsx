"use client";

import { useState } from "react";

interface ShareButtonProps {
  title: string;
  url: string;
  text: string;
}

export function ShareButton({ title, url, text }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    // Use the Web Share API when available (mobile browsers, some desktops)
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, url, text });
        return;
      } catch (err) {
        // User cancelled or share failed — fall back to clipboard
        if (err instanceof Error && err.name === "AbortError") {
          return; // User deliberately cancelled
        }
      }
    }

    // Clipboard fallback
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // If clipboard also fails, do nothing — the URL is visible in the address bar
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="btn-transition inline-flex min-h-10 items-center gap-2 rounded-full border border-midnight/20 bg-white px-4 py-2 text-sm font-semibold text-midnight hover:border-midnight/40 hover:bg-mist focus-ring active:bg-line/60"
      aria-label={copied ? "Link copied to clipboard" : "Share this article"}
    >
      {copied ? (
        <span key="copied" className="animate-fade-in inline-flex items-center gap-2">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="2 8 6 12 14 4" />
          </svg>
          Link copied
        </span>
      ) : (
        <span key="share" className="animate-fade-in inline-flex items-center gap-2">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="3" r="1.5" />
            <circle cx="4" cy="8" r="1.5" />
            <circle cx="12" cy="13" r="1.5" />
            <line x1="10.5" y1="3.75" x2="5.5" y2="7.25" />
            <line x1="10.5" y1="12.25" x2="5.5" y2="8.75" />
          </svg>
          Share
        </span>
      )}
    </button>
  );
}
