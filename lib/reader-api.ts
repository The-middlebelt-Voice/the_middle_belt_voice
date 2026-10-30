import { PUBLIC_API_BASE } from "@/lib/api-url";
import { withVisitorHeader } from "@/lib/visitor-id";

const API_BASE = PUBLIC_API_BASE;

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
  status: "pending" | "approved" | "rejected" | "spam";
  message: string;
  comment?: PublicComment;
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
  const headers = withVisitorHeader(new Headers(options.headers));
  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  // Use a 20-second timeout so cold-starting backends fail fast
  // rather than hanging indefinitely in the browser.
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 20_000);

  // Merge caller's signal with our timeout signal
  const callerSignal = options.signal;
  let mergedSignal: AbortSignal = timeoutController.signal;

  if (callerSignal) {
    // If the caller provides a signal, abort on whichever fires first
    const merged = AbortSignal.any
      ? AbortSignal.any([callerSignal, timeoutController.signal])
      : timeoutController.signal;
    mergedSignal = merged;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
      signal: mergedSignal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    // Convert network errors / aborts to user-friendly messages
    if (err instanceof DOMException && err.name === "AbortError") {
      if (timeoutController.signal.aborted && !(callerSignal?.aborted)) {
        throw new ReaderApiError(
          0,
          "REQUEST_TIMEOUT",
          "The request timed out. The server may be starting up — please try again in a moment.",
        );
      }
    }
    if (err instanceof TypeError && err.message === "Failed to fetch") {
      throw new ReaderApiError(
        0,
        "NETWORK_ERROR",
        "Could not reach the server. Please check your connection and try again.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.status === 204) {
    return undefined as T;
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


export type ConversationStatus = "open" | "awaiting_response" | "closed";

export interface GuestConversationMessage {
  id: string;
  senderType: "guest" | "admin";
  body: string;
  createdAt: string;
}

export interface GuestConversation {
  id: string;
  subject: string;
  status: ConversationStatus;
  tokenExpiresAt: string;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  messages: GuestConversationMessage[];
}

export interface CreateGuestConversationResult {
  id: string;
  accessToken: string;
  subject: string;
  status: ConversationStatus;
  tokenExpiresAt: string;
  lastMessageAt: string | null;
  createdAt: string;
  message: string;
}

export interface GuestMessageResult {
  message: GuestConversationMessage;
  status: ConversationStatus;
}

function conversationHeaders(accessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

export function createGuestConversation(input: {
  subject: string;
  contactName: string;
  contactEmail: string;
  message: string;
  website?: string;
}): Promise<CreateGuestConversationResult> {
  return request<CreateGuestConversationResult>("/messages", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function fetchGuestConversation(
  id: string,
  accessToken: string,
  options: { signal?: AbortSignal } = {},
): Promise<GuestConversation> {
  return request<GuestConversation>(
    `/messages/${encodeURIComponent(id)}`,
    {
      headers: conversationHeaders(accessToken),
      signal: options.signal,
    },
  );
}

export function sendGuestMessage(
  id: string,
  accessToken: string,
  body: string,
): Promise<GuestMessageResult> {
  return request<GuestMessageResult>(
    `/messages/${encodeURIComponent(id)}/messages`,
    {
      method: "POST",
      headers: conversationHeaders(accessToken),
      body: JSON.stringify({ body }),
    },
  );
}

export function markGuestConversationRead(
  id: string,
  accessToken: string,
): Promise<void> {
  return request<void>(`/messages/${encodeURIComponent(id)}/read`, {
    method: "POST",
    headers: conversationHeaders(accessToken),
  });
}

// ─── Email subscriptions ──────────────────────────────────────────────────────

export interface PublicCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  articleCount: number;
}

/**
 * Fetches the list of active public categories. Safe to call from Client
 * Components — uses the reader-API fetch helper (no server-only imports).
 */
export function fetchCategoriesForSubscription(): Promise<PublicCategoryItem[]> {
  return request<PublicCategoryItem[]>("/categories");
}

export interface SubscriptionData {
  id: string;
  status: "pending" | "active" | "unsubscribed";
  categoryIds: string[];
  verifiedAt: string | null;
  createdAt: string;
}

export interface SubscribeResult {
  message: string;
  /** Development-only: raw verification token (omitted in production). */
  verificationToken?: string;
}

export interface VerifyResult extends SubscriptionData {
  /** Development-only: raw manage-preferences token (omitted in production). */
  manageToken?: string;
}

export interface ManageResult extends SubscriptionData {
  message?: string;
}

export interface UnsubscribeContext {
  maskedEmail: string;
}

export interface UnsubscribeResult {
  maskedEmail: string;
  message: string;
}

export function subscribeToCategories(input: {
  email: string;
  categoryIds: string[];
  website?: string;
}): Promise<SubscribeResult> {
  return request<SubscribeResult>("/subscribe", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifySubscription(token: string): Promise<VerifyResult> {
  return request<VerifyResult>(
    `/subscribe/verify?token=${encodeURIComponent(token)}`,
  );
}

export function loadSubscriptionPreferences(
  token: string,
): Promise<ManageResult> {
  return request<ManageResult>(
    `/subscribe/manage?token=${encodeURIComponent(token)}`,
  );
}

export function updateSubscriptionPreferences(
  token: string,
  categoryIds: string[],
): Promise<ManageResult> {
  return request<ManageResult>("/subscribe/manage", {
    method: "PATCH",
    body: JSON.stringify({ token, categoryIds }),
  });
}

export function loadUnsubscribeContext(
  token: string,
): Promise<UnsubscribeContext> {
  return request<UnsubscribeContext>(
    `/subscribe/unsubscribe?token=${encodeURIComponent(token)}`,
  );
}

export function confirmUnsubscribe(token: string): Promise<UnsubscribeResult> {
  return request<UnsubscribeResult>("/subscribe/unsubscribe", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}
