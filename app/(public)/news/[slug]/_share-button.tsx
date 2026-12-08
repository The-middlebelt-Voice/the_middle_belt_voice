"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Share2 } from "lucide-react";

type ShareContentType = "article" | "magazine";

interface ShareButtonProps {
  url: string;
  title: string;
  contentType?: ShareContentType;
}

function copyToClipboard(url: string, title: string): boolean {
  // Try ClipboardItem first (supports text/plain and text/html)
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([url], { type: "text/plain" }),
          "text/html": new Blob([`<a href="${url}" rel="noopener noreferrer">${title}</a>`], { type: "text/html" }),
        }),
      ]);
      return true;
    } catch (e) {
      // Fall through to other methods
    }
  }

  // Fallback: navigator.clipboard.writeText
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      navigator.clipboard.writeText(url);
      return true;
    } catch (e) {
      // Fall through
    }
  }

  // Fallback: hidden textarea + execCommand
  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

export function ShareButton({ url, title, contentType = "article" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleCopy = () => {
    const success = copyToClipboard(url, title);
    setCopied(success);
    if (success) {
      // Reset after 2 seconds
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  };

  const handleMenuOutsideClick = (e: MouseEvent) => {
    if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
      setCopied(false);
    }
  };

  const handleEscapeKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setCopied(false);
      document.removeEventListener("keydown", handleEscapeKey);
    }
  };

  // Click outside closes the menu
  useEffect(() => {
    document.addEventListener("mousedown", handleMenuOutsideClick);
    return () => document.removeEventListener("mousedown", handleMenuOutsideClick);
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape") { setCopied(false) } });
    return () => document.removeEventListener("keydown", handleEscapeKey);
  }, []);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 right-0 w-48 md:w-56 rounded-lg border bg-white shadow-lg py-2 md:py-3 origin-top-right transform translate-y-1 opacity-0 invisible border-t duration-200"
      role="menu"
      aria-haspopup="true"
      aria-expanded="false"
      onClick={e => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) { setCopied(false) } }}
    >
      <div className="flex flex-col p-2 space-y-1">
        {/* Copy link option */}
        <button
          role="menuitem"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#1a2024] hover:bg-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a2024]"
          onClick={handleCopy}
          tabIndex={0}
        >
          <svg
            className="size-4 shrink-0 text-[#0a0a0a]"
            aria-hidden="true"
            viewBox="0 0 20 20"
          >
            <path
              fill="currentColor"
              d="M8 1a1 1 0 00-1 1v3a1 1 0 001 1h5a1 1 0 001-1V3a1 1 0 00-1-1H8zm0 2a1 1 0 011 1v5a1 1 0 001 1h5a1 1 0 01-1 1v-5zM8 7a1 1 0 011 1v5a1 1 0 001 1h5a1 1 0 01-1 1v-5zM8 13a1 1 0 011 1v5a1 1 0 001 1h5a1 1 0 01-1 1v-5zM8 19a1 1 0 011 1v5a1 1 0 001 1h5a1 1 0 01-1 1v-5z"
            />
          </svg>
          <span className="sr-only">Copy link</span>
          Copy link
        </button>

        {/* WhatsApp option */}
        <button
          role="menuitem"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#1a2024] hover:bg-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a2024]"
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${title}
${url}`)}`, `_blank`, `noopener noreferrer`)}
          tabIndex={0}
        >
          <svg
            className="size-4 shrink-0 text-[#25D366]"
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path
              fill="currentColor"
              d="M18.41 20.82h2.16l-5.87-11.88L4.91 9.45l3.52-4.38L.08 2.55l7.38-5.08L2.16 0H0v20h20.3l1.83-5.08L18.37 3.77l5.87 11.88h2.16zM0 4.08l5.16 12.08C5.54 16.83 9.68 18 13.94 18h2.16l5.86-11.88L22.08 4.08l-5.16-12.08zM12 6.5C9.54 6.5 7.25 8.06 5.2 11.05a1.99 1.99 0 0 0 0 2.99 1.99 1.99 0 0 0 2.88 0C14.75 8.06 12.46 6.5 12 6.5z"
            />
          </svg>
          <span className="sr-only">Share on WhatsApp</span>
          WhatsApp
        </button>

        {/* Facebook option */}
        <button
          role="menuitem"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#1a2024] hover:bg-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a2024]"
          onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, `_blank`, `noopener noreferrer`)}
          tabIndex={0}
        >
          <svg
            className="size-4 shrink-0 text-[#1877F2]"
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path
              fill="currentColor"
              d="M23.44 7.85h2.22l-6.14-5.88H16l1.95 10.75L13.05 20.48l5.88 3.08L20.76 3.95l-6.14 5.88H22.7l-4.88 8.77L15.58 2l1.88-5.58L13.94 1.08zM12 0l-1.08 4.93a2 2 0 0 0 1.82 1.97L17.84 8H6.16l-1.82 5.16 1.82 5.16H12a2 2 0 0 0 2 2l3.88 1.97a2 2 0 0 0 1.82-1.97L12 0z"
            />
          </svg>
          <span className="sr-only">Share on Facebook</span>
          Facebook
        </button>
      </div>
    </div>
  );
}
