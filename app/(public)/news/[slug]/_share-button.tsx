"use client";

import { useState } from "react";

interface ShareButtonProps {
  title: string;
  url: string;
  text: string;
}

function normalizeUrl(input: string) {
  try {
    if (input.startsWith("http://") || input.startsWith("https://")) {
      const u = new URL(input);
      if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && typeof window !== "undefined") {
        return `${window.location.origin}${u.pathname}${u.search}${u.hash}`;
      }
      return u.toString();
    }
    if (typeof window !== "undefined") {
      return `${window.location.origin}${input.startsWith("/") ? input : `/${input}`}`;
    }
    return input;
  } catch {
    if (typeof window !== "undefined" && input.startsWith("/")) {
      return `${window.location.origin}${input}`;
    }
    return input;
  }
}

export function ShareButton({ title, url, text }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const shareUrl = normalizeUrl(url);

  async function handleShare() {
    setError(false);
    // Use the Web Share API when available (mobile browsers, some desktops)
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, url: shareUrl, text });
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
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        return;
      }
    } catch {
      // ignore
    }

    // Fallback for older browsers
    try {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.left = "-999999px";
      textarea.style.top = "-999999px";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      return;
    } catch {
      setError(true);
      setTimeout(() => setError(false), 2500);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleShare}
        className="btn-transition inline-flex min-h-10 items-center gap-2 rounded-full border border-midnight/20 bg-white px-4 py-2 text-sm font-semibold text-midnight hover:border-midnight/40 hover:bg-mist focus-ring active:bg-line/60"
        aria-label={copied ? "Article link copied!" : error ? "Failed to copy link" : "Share this article"}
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
            Article link copied!
          </span>
        ) : error ? (
          <span key="error" className="animate-fade-in inline-flex items-center gap-2">
            Copy failed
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
      {error ? (
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-slate-muted underline"
        >
          {shareUrl}
        </a>
      ) : null}
    </div>
  );
}
