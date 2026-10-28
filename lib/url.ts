import { siteUrl } from "@/lib/site";

export function getArticleUrl(slug: string): string {
  const base = siteUrl?.replace(/\/$/, "");
  if (!base) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/news/${slug}`;
    }
    if (process.env.NODE_ENV === "production") {
      // Avoid localhost in production; rely on runtime origin where possible
      throw new Error("NEXT_PUBLIC_SITE_URL must be configured in production");
    }
    return `http://localhost:3000/news/${slug}`;
  }
  // Never allow localhost/internal URLs
  try {
    const u = new URL(base);
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") {
      if (typeof window !== "undefined") {
        return `${window.location.origin}/news/${slug}`;
      }
      if (process.env.NODE_ENV === "production") {
        throw new Error("NEXT_PUBLIC_SITE_URL must not be localhost in production");
      }
    }
  } catch {
    // ignore
  }
  return `${base}/news/${slug}`;
}

export function getCanonicalArticleUrl(slug: string, canonicalUrl?: string | null): { canonical: string; absolute: string } {
  if (canonicalUrl && canonicalUrl.trim()) {
    const c = canonicalUrl.trim();
    // If it's absolute, use as-is; if relative, resolve against site/base
    if (c.startsWith("http://") || c.startsWith("https://")) {
      return { canonical: c, absolute: c };
    }
    const base = siteUrl?.replace(/\/$/, "");
    const absolute = base ? `${base}${c.startsWith("/") ? c : `/${c}`}` : c;
    return { canonical: c, absolute };
  }
  const absolute = getArticleUrl(slug);
  return { canonical: `/news/${slug}`, absolute };
}

export function buildShareUrl(url: string): string {
  try {
    const u = new URL(url, typeof window !== "undefined" ? window.location.origin : undefined);
    // Ensure absolute
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") {
      if (typeof window !== "undefined" && window.location.origin && !window.location.origin.includes("localhost")) {
        return `${window.location.origin}${u.pathname}${u.search}${u.hash}`;
      }
    }
    return u.toString();
  } catch {
    return url;
  }
}
