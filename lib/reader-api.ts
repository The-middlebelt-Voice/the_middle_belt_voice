const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");

export interface PublicComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface PublicInteractionMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ArticleInteractions {
  articleId: string;
  likes: {
    count: number;
    liked: boolean;
  };
  comments: {
    items: PublicComment[];
    meta: PublicInteractionMeta;
  };
}

export interface LikeSummary {
  count: number;
  liked: boolean;
}

export interface CommentSubmissionResult {
  id?: string;
  status: "pending";
  message: string;
}

export class ReaderApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ReaderApiError";
    this.status = status;
    this.code = code;
  }
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | null;
    throw new ReaderApiError(
      response.status,
      errorBody?.error?.code ?? "REQUEST_FAILED",
      errorBody?.error?.message ?? "The request could not be completed.",
    );
  }

  return (body as { data: T }).data;
}

export function fetchArticleInteractions(
  slug: string,
  options: {
    page?: number;
    limit?: number;
    signal?: AbortSignal;
  } = {},
): Promise<ArticleInteractions> {
  const query = new URLSearchParams();

  if (options.page !== undefined) {
    query.set("page", String(options.page));
  }

  if (options.limit !== undefined) {
    query.set("limit", String(options.limit));
  }

  const suffix = query.size > 0 ? `?${query.toString()}` : "";

  return request<ArticleInteractions>(
    `/articles/${encodeURIComponent(slug)}/interactions${suffix}`,
    { signal: options.signal },
  );
}

export function likeArticle(slug: string): Promise<LikeSummary> {
  return request<LikeSummary>(
    `/articles/${encodeURIComponent(slug)}/likes`,
    { method: "POST" },
  );
}

export function unlikeArticle(slug: string): Promise<LikeSummary> {
  return request<LikeSummary>(
    `/articles/${encodeURIComponent(slug)}/likes`,
    { method: "DELETE" },
  );
}

export function submitArticleComment(
  slug: string,
  input: {
    authorName: string;
    body: string;
    website?: string;
  },
): Promise<CommentSubmissionResult> {
  return request<CommentSubmissionResult>(
    `/articles/${encodeURIComponent(slug)}/comments`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}
