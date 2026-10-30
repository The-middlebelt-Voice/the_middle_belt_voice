/**
 * Single source of truth for the API base URLs.
 *
 * Browser requests always use the same-origin `/api` path so they go through
 * the Next.js rewrite proxy. This keeps reader cookies same-site, avoids CORS
 * failures, and works for every deployment host without extra configuration.
 *
 * Server Components cannot call a relative URL, so they use the absolute API
 * origin instead. `API_PROXY_TARGET` is the server-only rewrite target;
 * `NEXT_PUBLIC_API_URL` (plus the legacy `NEXT_PUBLIC_API_BASE_URL` and
 * `NEXT_PUBLIC_API_BASE` names) remains accepted as a fallback.
 */

const DEFAULT_SERVER_API_BASE = "http://localhost:4000/api";
const BROWSER_API_BASE = "/api";

function withApiSuffix(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;
}

function normalizeApiBase(
  value: string | undefined | null,
): string | null {
  const raw = value?.trim();

  if (!raw) {
    return null;
  }

  if (raw.startsWith("/")) {
    return withApiSuffix(raw) || BROWSER_API_BASE;
  }

  try {
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`,
    );

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    url.pathname = withApiSuffix(url.pathname);
    url.search = "";
    url.hash = "";

    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function resolveConfiguredPublicApiBase(): string | null {
  return normalizeApiBase(
    process.env.NEXT_PUBLIC_API_URL ??
      process.env.NEXT_PUBLIC_API_BASE_URL ??
      process.env.NEXT_PUBLIC_API_BASE,
  );
}

function resolveServerApiBase(): string {
  return (
    resolveConfiguredPublicApiBase() ??
    normalizeApiBase(process.env.API_PROXY_TARGET) ??
    DEFAULT_SERVER_API_BASE
  );
}

/**
 * Absolute public API base used for Socket.IO. Real-time connections cannot go
 * through the Next.js rewrite proxy, so they connect to the API origin
 * directly instead of the browser's same-origin `/api` path.
 */
export const ABSOLUTE_PUBLIC_API_BASE =
  resolveConfiguredPublicApiBase() ?? DEFAULT_SERVER_API_BASE;

/**
 * Absolute base used by Server Components and other code that cannot fetch a
 * relative URL.
 */
export const SERVER_API_BASE =
  typeof window === "undefined"
    ? resolveServerApiBase()
    : ABSOLUTE_PUBLIC_API_BASE;

/**
 * Base used by browser REST requests. Always relative so requests stay
 * same-origin, keep reader cookies first-party, and are proxied by the Next.js
 * rewrite.
 */
export const PUBLIC_API_BASE = BROWSER_API_BASE;
