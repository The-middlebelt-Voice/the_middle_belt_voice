"use client";

import { useSyncExternalStore, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "mbv-cookie-consent-v1";

/**
 * Cookie consent banner displayed at the bottom of the public layout.
 *
 * Shows when no consent choice has been stored. When the visitor accepts,
 * the choice is saved to localStorage and the banner is hidden permanently
 * until the stored value is cleared.
 *
 * If browser storage is unavailable (private mode, disabled, etc.) the
 * banner does not crash — it simply remains visible and the accept handler
 * falls back to hiding it in component state.
 *
 * `useSyncExternalStore` reads localStorage only after mount, returning
 * `null` during SSR to avoid hydration mismatches.
 */

function subscribe(callback: () => void): () => void {
  // Listen for storage events (e.g. consent changed in another tab).
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getConsentSnapshot(): string | null {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    // localStorage may be unavailable (private mode, disabled, etc.)
    return null;
  }
}

function getServerSnapshot(): string | null {
  // During SSR, no localStorage exists.
  return null;
}

export function CookieConsentBanner() {
  const storedConsent = useSyncExternalStore(
    subscribe,
    getConsentSnapshot,
    getServerSnapshot,
  );

  // Local override so clicking "Accept" hides the banner immediately
  // without waiting for a storage event to fire.
  const [locallyAccepted, setLocallyAccepted] = useState(false);

  const hasConsented = storedConsent === "accepted" || locallyAccepted;

  if (hasConsented) {
    return null;
  }

  function handleAccept() {
    try {
      localStorage.setItem(CONSENT_KEY, "accepted");
    } catch {
      // If storage is unavailable, just hide the banner visually.
    }
    setLocallyAccepted(true);
  }

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 animate-fade-up px-4 pb-4 sm:px-6 sm:pb-6"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom), 1rem)",
      }}
    >
      <div className="mx-auto w-full max-w-4xl rounded-xl border border-line bg-white p-5 shadow-card-hover sm:p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
          <p className="flex-1 text-sm leading-relaxed text-slate-muted">
            We use cookies and similar technologies to support essential site
            functionality and, where applicable, understand how visitors use
            our website. You can learn more in our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-midnight underline decoration-line underline-offset-2 hover:decoration-midnight focus-ring"
            >
              Privacy Policy
            </Link>
            .
          </p>
          <button
            type="button"
            onClick={handleAccept}
            className="btn-transition inline-flex shrink-0 items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-white focus-ring"
            style={{ backgroundColor: "#142B45" }}
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
