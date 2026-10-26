/**
 * Public API helpers for the Next.js frontend.
 *
 * These functions fetch only publicly visible content (published articles and
 * active categories) from the Express backend. They are intended for use in
 * Server Components and are never called with credentials or admin tokens.
 */

import { cacheLife, cacheTag } from "next/cache";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");

// ─── Public types ─────────────────────────────────────────────────────────────

export type ArticleFormat =
  | "news"
  | "feature"
  | "opinion"
  | "analysis"
  | "interview"
  | "sponsored";

export interface PublicArticleCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PublicArticleTag {
  id: string;
  name: string;
  slug: string;
}

export interface PublicArticleMedia {
  id: string;
  mimeType: string;
  kind: string;
  width: number | null;
  height: number | null;
}

export interface PublicSourceReference {
  title: string;
  url: string | null;
  publisher: string | null;
}

/** Article shape returned by the public listing and detail endpoints. */
export interface PublicArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  format: ArticleFormat;
  category: PublicArticleCategory | null;
  byline: string | null;
  tags: PublicArticleTag[];
  featuredMedia: PublicArticleMedia | null;
  sourceReferences: PublicSourceReference[];
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

/** Category shape returned by the public listing and detail endpoints. */
export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  articleCount: number;
}

// ─── Error handling ───────────────────────────────────────────────────────────

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const err = body as ApiErrorBody | null;
    throw new ApiError(
      response.status,
      err?.error?.code ?? "REQUEST_FAILED",
      err?.error?.message ?? "The request could not be completed.",
    );
  }

  return (body as { data: T }).data;
}

// ─── Public articles ──────────────────────────────────────────────────────────

/**
 * Fetch all published articles ordered by publication date descending.
 * Returns an empty array when the API is unavailable so the page degrades
 * gracefully rather than throwing during static generation.
 */
export async function fetchPublishedArticles(): Promise<PublicArticle[]> {
  try {
    return await apiFetch<PublicArticle[]>("/articles", {
      next: { tags: ["articles"] },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return [];
    }
    throw error;
  }
}

/**
 * Fetch a single published article by slug.
 * Returns null when the article does not exist (404).
 * Throws on unexpected errors.
 */
export async function fetchPublishedArticleBySlug(
  slug: string,
): Promise<PublicArticle | null> {
  try {
    return await apiFetch<PublicArticle>(`/articles/${encodeURIComponent(slug)}`, {
      next: { tags: ["articles", `article:${slug}`] },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// ─── Public categories ────────────────────────────────────────────────────────

/**
 * Fetch all active categories with their published article counts.
 * Returns an empty array when the API is unavailable.
 */
export async function fetchPublicCategories(): Promise<PublicCategory[]> {
  try {
    return await apiFetch<PublicCategory[]>("/categories", {
      next: { tags: ["categories"] },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return [];
    }
    throw error;
  }
}

/**
 * Fetch a single active category by slug.
 * Returns null when the category does not exist (404).
 */
export async function fetchPublicCategoryBySlug(
  slug: string,
): Promise<PublicCategory | null> {
  try {
    return await apiFetch<PublicCategory>(
      `/categories/${encodeURIComponent(slug)}`,
      { next: { tags: ["categories", `category:${slug}`] } },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Fetch published articles belonging to a specific category.
 * The backend currently returns all published articles in one call, so we
 * filter by category slug client-side. When the API gains a category filter
 * parameter this helper can be updated without changing callers.
 */
export async function fetchArticlesByCategory(
  categorySlug: string,
): Promise<PublicArticle[]> {
  const all = await fetchPublishedArticles();
  return all.filter(
    (article) => article.category?.slug === categorySlug,
  );
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

const FORMAT_LABELS: Record<ArticleFormat, string> = {
  news: "News",
  feature: "Feature",
  opinion: "Opinion",
  analysis: "Analysis",
  interview: "Interview",
  sponsored: "Sponsored",
};

export function formatLabel(format: ArticleFormat): string {
  return FORMAT_LABELS[format] ?? format;
}

/** Returns true for formats that should carry an editorial label. */
export function isLabelledFormat(format: ArticleFormat): boolean {
  return (
    format === "opinion" ||
    format === "analysis" ||
    format === "interview" ||
    format === "sponsored"
  );
}

export function formatPublishedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatUpdatedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ─── Public magazines ──────────────────────────────────────────────────────────

export interface PublicMagazineMedia {
  id: string;
  mimeType: string;
  kind: string;
  width: number | null;
  height: number | null;
}

export interface PublicMagazine {
  id: string;
  title: string;
  slug: string;
  editionNumber: string | null;
  description: string | null;
  coverMedia: PublicMagazineMedia | null;
  fileMedia: PublicMagazineMedia | null;
  downloadEnabled: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

/**
 * Fetch all published magazine editions ordered by publication date descending.
 * Returns an empty array when the API is unavailable.
 */
export async function fetchPublicMagazines(): Promise<PublicMagazine[]> {
  "use cache";
  cacheLife("days");
  cacheTag("magazines");

  try {
    return await apiFetch<PublicMagazine[]>("/magazines", {
      next: { tags: ["magazines"] },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return [];
    }
    throw error;
  }
}

/**
 * Fetch a single published magazine by slug.
 * Returns null when the magazine does not exist (404).
 */
export async function fetchPublicMagazineBySlug(
  slug: string,
): Promise<PublicMagazine | null> {
  try {
    return await apiFetch<PublicMagazine>(
      `/magazines/${encodeURIComponent(slug)}`,
      { next: { tags: ["magazines", `magazine:${slug}`] } },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
