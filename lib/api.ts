/**
 * Public API helpers for the Next.js frontend.
 *
 * These functions fetch only publicly visible content (published articles and
 * active categories) from the Express backend. They are intended for use in
 * Server Components and are never called with credentials or admin tokens.
 */



import { PUBLIC_API_BASE, SERVER_API_BASE } from "@/lib/api-url";

const API_BASE =
  typeof window === "undefined" ? SERVER_API_BASE : PUBLIC_API_BASE;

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
  publicUrl: string | null;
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

export type PublicContentSort = "newest" | "oldest" | "relevance";

export interface PublicListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  sort: PublicContentSort;
  query: string | null;
}

export interface PublicTag {
  id: string;
  name: string;
  slug: string;
  articleCount: number;
}

export interface PublicArticleListParams {
  q?: string;
  category?: string;
  tag?: string;
  format?: ArticleFormat;
  sort?: PublicContentSort;
  page?: number;
  limit?: number;
}

export interface PublicArticleListResult {
  articles: PublicArticle[];
  meta: PublicListMeta;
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

async function apiRequest<T>(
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

  return body as T;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const body = await apiRequest<{ data: T }>(path, options);
  return body.data;
}

async function apiFetchWithMeta<T, M>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T; meta: M }> {
  return apiRequest<{ data: T; meta: M }>(path, options);
}

function buildListQuery(
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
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
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return [];
    }
    throw error;
  }
}

export async function fetchArticleList(
  params: PublicArticleListParams = {},
): Promise<PublicArticleListResult> {
  const query = buildListQuery({
    q: params.q,
    category: params.category,
    tag: params.tag,
    format: params.format,
    sort: params.sort,
    page: params.page,
    limit: params.limit,
  });

  const result = await apiFetchWithMeta<PublicArticle[], PublicListMeta>(
    `/articles${query}`,
    { next: { tags: ["articles"] } },
  );

  return { articles: result.data, meta: result.meta };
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
      cache: "no-store",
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
      cache: "no-store",
    });
  } catch (error) {
    // Return an empty array when the API is unavailable (network error, 503,
    // or any other server error) so static generation degrades gracefully.
    if (
      error instanceof TypeError ||
      (error instanceof ApiError && error.status >= 500)
    ) {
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
      { cache: "no-store" },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Fetch active topics used by published articles.
 * Returns an empty array when the API is unavailable.
 */
export async function fetchPublicTags(): Promise<PublicTag[]> {
  try {
    return await apiFetch<PublicTag[]>("/tags", {
      next: { tags: ["articles"] },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) {
      return [];
    }
    throw error;
  }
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
  publicUrl: string | null;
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

export function getMagazineCoverMedia(
  magazine: PublicMagazine,
): PublicMagazineMedia | null {
  for (const media of [magazine.coverMedia, magazine.fileMedia]) {
    if (media?.kind === "image" && media.publicUrl) {
      return media;
    }
  }

  return null;
}

export interface PublicMagazineListParams {
  q?: string;
  sort?: PublicContentSort;
  page?: number;
  limit?: number;
}

export interface PublicMagazineListResult {
  magazines: PublicMagazine[];
  meta: PublicListMeta;
}

export async function fetchMagazineList(
  params: PublicMagazineListParams = {},
): Promise<PublicMagazineListResult> {
  const query = buildListQuery({
    q: params.q,
    sort: params.sort,
    page: params.page,
    limit: params.limit,
  });

  const result = await apiFetchWithMeta<PublicMagazine[], PublicListMeta>(
    `/magazines${query}`,
    { next: { tags: ["magazines"] } },
  );

  return { magazines: result.data, meta: result.meta };
}

/**
 * Fetch published magazine editions ordered by publication date descending.
 * Returns an empty array when the API is unavailable.
 */
export async function fetchPublicMagazines(): Promise<PublicMagazine[]> {
  try {
    return await apiFetch<PublicMagazine[]>("/magazines", {
      cache: "no-store",
    });
  } catch (error) {
    // Return an empty array when the API is unavailable (network error, 503,
    // or any other server error) so static generation degrades gracefully.
    if (
      error instanceof TypeError ||
      (error instanceof ApiError && error.status >= 500)
    ) {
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
      { cache: "no-store" },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
