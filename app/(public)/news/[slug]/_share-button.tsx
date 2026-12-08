"use client";

import { useEffect, useRef, useState } from "react";
import { Share2, Link2, Check } from "lucide-react";

type ShareContentType = "article" | "magazine";

interface ShareButtonProps {
  url: string;
  title: string;
  contentType?: ShareContentType;
  articleId?: string;
  magazineId?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function copyLink(url: string, title: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof ClipboardItem !== "undefined"
    ) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([url], { type: "text/plain" }),
          "text/html": new Blob(
            [`<a href="${escapeHtml(url)}">${escapeHtml(title)}</a>`],
            { type: "text/html" },
          ),
        }),
      ]);
      return true;
    }
  } catch {
    // fall through
  }
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // fall through
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ShareButton({ url, title }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    const ok = await copyLink(url, title);
    setStatus(ok ? "copied" : "failed");
    setOpen(false);
  }

  function openWindow(target: string) {
    window.open(target, "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  const itemClass =
    "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium text-[#1a2024] hover:bg-[#f2f4f6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a2024]";

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#1a2024] bg-white px-4 py-2 text-sm font-semibold text-[#1a2024] hover:bg-[#f2f4f6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a2024]"
      >
        <Share2 className="size-4" aria-hidden="true" />
        Share
      </button>

      <span className="sr-only" aria-live="polite">
        {status === "copied" ? "Link copied" : status === "failed" ? "Couldn't copy" : ""}
      </span>
      {status !== "idle" && (
        <span className="ml-3 text-sm font-medium text-[#1a2024]" aria-hidden="true">
          {status === "copied" ? "Link copied" : "Couldn't copy"}
        </span>
      )}

      {open && (
        <div
          role="menu"
          className="absolute left-0 z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-[#d9dee3] bg-white p-2 shadow-lg"
        >
          <button type="button" role="menuitem" onClick={handleCopy} className={itemClass}>
            {status === "copied" ? (
              <Check className="size-5" aria-hidden="true" />
            ) : (
              <Link2 className="size-5" aria-hidden="true" />
            )}
            Copy link
          </button>

          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() =>
              openWindow(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`)
            }
          >
            <svg className="size-5 shrink-0 text-[#25D366]" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
              />
            </svg>
            WhatsApp
          </button>

          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() =>
              openWindow(
                `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
              )
            }
          >
            <svg className="size-5 shrink-0 text-[#1877F2]" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
              />
            </svg>
            Facebook
          </button>
        </div>
      )}
    </div>
  );
}
