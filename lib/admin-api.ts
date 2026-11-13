export const API_BASE_URL = (
  "/api"
).replace(/\/+$/, "");

export interface AdminUserSummary {
  id: string;
  email: string;
  displayName: string;
  /** Public URL of the administrator's profile image, when one is set. */
  profileImageUrl: string | null;
  role: {
    id: string;
    name: string;
  };
}

export interface AdminSessionData {
  user: AdminUserSummary;
  permissions: string[];
  csrfToken: string;
}

export interface AdminAdministratorRecord {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminInvitationRecord {
  id: string;
  email: string;
  invitedBy: { id: string; displayName: string };
  createdAt: string;
  expiresAt: string;
}

export interface AdminDashboardOverview {
  articles: {
    total: number;
    published: number;
    drafts: number;
    scheduled: number;
  };
  categories: { active: number };
  magazines: { total: number };
  comments: { pending: number };
  messages: { openConversations: number };
  media: { total: number };
  subscriptions: { active: number };
  notifications: { unread: number };
}

export type AdminDashboardActivityCategory =
  | "content"
  | "comments"
  | "subscriptions"
  | "messages"
  | "administration";

export interface AdminDashboardActivityItem {
  id: string;
  action: string;
  category: AdminDashboardActivityCategory;
  title: string;
  description: string | null;
  occurredAt: string;
  actor: {
    id: string | null;
    displayName: string;
    kind: "admin" | "reader" | "system";
  };
  href: string;
}

export interface AdminDashboardActivity {
  items: AdminDashboardActivityItem[];
  meta: {
    limit: number;
    generatedAt: string;
  };
}

export interface AdminDashboardDraftSummary {
  total: number;
  articles: number;
  articlesInReview: number;
  magazines: number;
  href: string;
}

export interface AdminDashboardScheduledSummary {
  total: number;
  overdue: number;
  nextScheduledAt: string | null;
  items: Array<{
    id: string;
    title: string;
    scheduledFor: string;
    href: string;
  }>;
  href: string;
}

export interface AdminDashboardOperations {
  generatedAt: string;
  drafts: AdminDashboardDraftSummary | null;
  scheduled: AdminDashboardScheduledSummary | null;
  comments: { pending: number; href: string } | null;
  media: {
    total: number;
    items: Array<{
      id: string;
      contentType: "article" | "magazine";
      title: string;
      issue: string;
      href: string;
    }>;
    href: string;
  } | null;
  backgroundJobs: {
    supported: false;
    reason: string;
  } | null;
}

export type AdminAnalyticsGranularity = "day" | "week" | "month";

export interface AdminAnalyticsPeriod {
  start: string;
  end: string;
  days: number;
  granularity: AdminAnalyticsGranularity;
}

export interface AdminAnalyticsPeriodQuery {
  days?: number;
  start?: string;
  end?: string;
  granularity?: AdminAnalyticsGranularity;
}

export interface AdminAnalyticsOverview {
  periodDays: number;
  period: AdminAnalyticsPeriod;
  trackingStartDate: string | null;
  totalViews: number;
  allTimeViews: number;
  allTimeShares: number;
  articleViews: number;
  magazineViews: number;
  totalShares: number;
  articleShares: number;
  magazineShares: number;
  approximateUniqueVisitors: number;
  content: {
    totalArticles: number;
    publishedArticles: number;
    draftArticles: number;
    reviewArticles: number;
    scheduledArticles: number;
    archivedArticles: number;
    totalMagazines: number;
    publishedMagazines: number;
    draftMagazines: number;
    archivedMagazines: number;
    totalContent: number;
    publishedContent: number;
  };
  engagement: {
    likes: number;
    approvedComments: number;
    shares: number;
    engagementActions: number;
    engagementRate: number | null;
    previous: {
      likes: number;
      approvedComments: number;
      shares: number;
      engagementActions: number;
      engagementRate: number | null;
    };
  };
  comments: {
    total: number;
    pending: number;
    submittedInPeriod: number;
    approvedInPeriod: number;
  };
  subscriptions: {
    total: number;
    active: number;
    pending: number;
    unsubscribed: number;
    newInPeriod: number;
    unsubscribedInPeriod: number;
    netInPeriod: number;
    activeAtStart: number;
    activeChange: number;
    activeGrowthRate: number | null;
  };
  comparison: {
    previousTotalViews: number;
    previousTotalShares: number;
    previousApproximateUniqueVisitors: number;
    previousLikes: number;
    previousApprovedComments: number;
    previousEngagementActions: number;
    previousEngagementRate: number | null;
    previousNewSubscribers: number;
    viewChange: number;
    viewChangePercent: number | null;
    shareChange: number;
    shareChangePercent: number | null;
    likeChange: number;
    likeChangePercent: number | null;
    commentChange: number;
    commentChangePercent: number | null;
    engagementChange: number;
    engagementChangePercent: number | null;
    subscriberChange: number;
    subscriberChangePercent: number | null;
  };
  viewsByDay: Array<{ date: string; count: number }>;
}

export type AdminAnalyticsRankingMetric =
  | "views"
  | "likes"
  | "comments"
  | "shares"
  | "engagement"
  | "engagement_rate";

export type AdminAnalyticsContentFilter = "all" | "article" | "magazine";

export interface AdminAnalyticsRankingEntry {
  id: string;
  title: string;
  slug: string;
  issueNumber: string | null;
  publishedAt: string | null;
  category: { id: string; name: string; slug: string } | null;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementActions: number;
  engagementRate: number | null;
  score: number;
}

export interface AdminAnalyticsTopContent {
  topArticles: AdminAnalyticsRankingEntry[];
  topMagazines: AdminAnalyticsRankingEntry[];
  meta: {
    period: AdminAnalyticsPeriod;
    page: number;
    limit: number;
    metric: AdminAnalyticsRankingMetric;
    contentType: AdminAnalyticsContentFilter;
    hasMore: boolean;
  };
}

export interface AdminAnalyticsTimeSeries {
  period: AdminAnalyticsPeriod;
  trackingStartDate: string | null;
  views: Array<{ date: string; count: number }>;
  engagement: Array<{
    date: string;
    likes: number;
    comments: number;
    shares: number;
    total: number;
  }>;
  publications: Array<{
    date: string;
    articles: number;
    magazines: number;
    total: number;
  }>;
  subscriptions: Array<{
    date: string;
    newSubscriptions: number;
    verifiedSubscriptions: number;
    unsubscribed: number;
    net: number;
    active: number;
  }>;
}

export type AdminAnalyticsCategorySort =
  | "views"
  | "engagement"
  | "comments"
  | "likes"
  | "shares"
  | "published_articles"
  | "new_articles"
  | "name";

export interface AdminAnalyticsCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  publishedArticles: number;
  newArticles: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementActions: number;
  engagementRate: number | null;
}

export interface AdminAnalyticsCategories {
  period: AdminAnalyticsPeriod;
  categories: AdminAnalyticsCategory[];
  meta: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
    sort: AdminAnalyticsCategorySort;
  };
}

export interface AdminAnalyticsRecentContentItem {
  contentType: AdminAnalyticsContentType;
  id: string;
  title: string;
  slug: string;
  issueNumber: string | null;
  category: { id: string; name: string; slug: string } | null;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementActions: number;
  engagementRate: number | null;
}

export interface AdminAnalyticsRecentContent {
  period: AdminAnalyticsPeriod;
  items: AdminAnalyticsRecentContentItem[];
}

export type AdminAnalyticsContentType = "article" | "magazine";

export interface AdminAnalyticsContentDetail {
  contentType: AdminAnalyticsContentType;
  id: string;
  title: string;
  slug: string;
  status: string;
  publishedAt: string | null;
  trackingStartDate: string | null;
  category: { id: string; name: string; slug: string } | null;
  editionNumber: string | null;
  periodDays: number;
  period: AdminAnalyticsPeriod;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  engagementActions: number;
  engagementRate: number | null;
  previousViews: number;
  previousLikes: number;
  previousComments: number;
  previousShares: number;
  previousEngagementActions: number;
  viewChange: number;
  viewChangePercent: number | null;
  likeChange: number;
  likeChangePercent: number | null;
  commentChange: number;
  commentChangePercent: number | null;
  shareChange: number;
  shareChangePercent: number | null;
  engagementActionsChange: number;
  engagementActionsChangePercent: number | null;
  viewsByDay: Array<{
    date: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
  }>;
  categoryPerformance: AdminAnalyticsCategory | null;
  sharesByPlatform: Array<{ platform: string; count: number }>;
}

export type AdminSubscriptionStatus = "pending" | "active" | "unsubscribed";

export interface AdminSubscription {
  id: string;
  email: string;
  status: AdminSubscriptionStatus;
  source: string | null;
  consentAt: string;
  verifiedAt: string | null;
  unsubscribedAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastSentAt: string | null;
  categories: Array<{ id: string; name: string; slug: string }>;
}

export interface AdminSubscriptionSummary {
  total: number;
  pending: number;
  active: number;
  unsubscribed: number;
  newLast30Days: number;
  unsubscribedLast30Days: number;
}

export interface AdminSubscriptionEvent {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: { id: string; displayName: string } | null;
}

export interface AdminSubscriptionActivity {
  id: string;
  action: string;
  email: string | null;
  createdAt: string;
  actor: { id: string; displayName: string } | null;
}

export function getDashboardOverview(): Promise<AdminDashboardOverview> {
  return request<AdminDashboardOverview>("/admin/dashboard/overview");
}

// ─── Category types ──────────────────────────────────────────────────────────

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryInput {
  name: string;
  slug?: string;
  description?: string | null;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string | null;
  sortOrder?: number;
}

export interface ReorderCategoryItem {
  id: string;
  sortOrder: number;
}

// ─── Article types ────────────────────────────────────────────────────────────

export type ArticleStatus =
  | "draft"
  | "review"
  | "scheduled"
  | "published"
  | "archived";

export type ArticleFormat =
  | "news"
  | "feature"
  | "opinion"
  | "analysis"
  | "interview"
  | "sponsored";

export interface ArticleTag {
  id: string;
  name: string;
  slug: string;
}

export interface ArticleMedia {
  id: string;
  originalName: string;
  mimeType: string;
  kind: string;
  visibility: string;
  width: number | null;
  height: number | null;
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface ArticleAuthor {
  id: string;
  displayName: string;
}

export interface SourceReference {
  title: string;
  url: string | null;
  publisher: string | null;
}

export interface AdminArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  status: ArticleStatus;
  format: ArticleFormat;
  category: ArticleCategory | null;
  author: ArticleAuthor | null;
  byline: string | null;
  tags: ArticleTag[];
  featuredMedia: ArticleMedia | null;
  editorialNotes: string | null;
  sourceReferences: SourceReference[];
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  publishedAt: string | null;
  scheduledFor: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminArticleListMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface AdminArticleList {
  items: AdminArticle[];
  meta: AdminArticleListMeta;
}

export interface CreateArticleInput {
  title: string;
  slug?: string;
  excerpt?: string | null;
  body: string;
  format: ArticleFormat;
  categoryId: string;
  byline?: string | null;
  tags?: string[];
  featuredMediaId?: string | null;
  editorialNotes?: string | null;
  sourceReferences?: SourceReference[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
}

export interface UpdateArticleInput {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  body?: string;
  format?: ArticleFormat;
  categoryId?: string;
  byline?: string | null;
  tags?: string[];
  featuredMediaId?: string | null;
  editorialNotes?: string | null;
  sourceReferences?: SourceReference[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
}

// ─── Magazine types ────────────────────────────────────────────────────────────

export type MagazineStatus = "draft" | "published" | "archived";

export interface AdminMagazineMedia {
  id: string;
  originalName: string;
  mimeType: string;
  kind: string;
  visibility: string;
  width: number | null;
  height: number | null;
  /** Public URL for publicly-accessible assets; null for private files. */
  publicUrl: string | null;
}

export interface AdminMagazine {
  id: string;
  title: string;
  slug: string;
  editionNumber: string | null;
  description: string | null;
  status: MagazineStatus;
  coverMedia: AdminMagazineMedia | null;
  fileMedia: AdminMagazineMedia | null;
  downloadEnabled: boolean;
  publishedAt: string | null;
  createdBy: { id: string; displayName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMagazineListMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface CreateMagazineInput {
  title: string;
  slug?: string;
  editionNumber?: string | null;
  description?: string | null;
  coverMediaId?: string | null;
  fileMediaId?: string | null;
  downloadEnabled?: boolean;
}

export interface UpdateMagazineInput {
  title?: string;
  slug?: string;
  editionNumber?: string | null;
  description?: string | null;
  coverMediaId?: string | null;
  fileMediaId?: string | null;
  downloadEnabled?: boolean;
}

export type CommentStatus = "pending" | "approved" | "rejected" | "spam";
export type CommentModerationStatus = Exclude<CommentStatus, "pending">;
export type CommentVisibility = "visible" | "hidden";

export interface AdminCommentArticle {
  id: string;
  title: string;
  slug: string;
  status: ArticleStatus;
}

export interface AdminComment {
  id: string;
  article: AdminCommentArticle | null;
  authorName: string;
  body: string;
  status: CommentStatus;
  visibility: CommentVisibility;
  moderatedAt: string | null;
  moderationNote: string | null;
  moderatedBy: { id: string; displayName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCommentListMeta {
  total: number;
  limit: number;
  offset: number;
}

export type ConversationStatus = "open" | "awaiting_response" | "closed";

export interface AdminConversationSummary {
  id: string;
  subject: string;
  contactName: string;
  contactEmail: string;
  status: ConversationStatus;
  unreadCount: number;
  assignedTo: { id: string; displayName: string } | null;
  lastMessageAt: string | null;
  tokenExpiresAt: string;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminConversationMessage {
  id: string;
  senderType: "guest" | "admin";
  body: string;
  createdAt: string;
  senderAdmin: { id: string; displayName: string } | null;
  readByAdminAt: string | null;
  readByGuestAt: string | null;
}

export interface AdminConversationDetail extends AdminConversationSummary {
  messages: AdminConversationMessage[];
}

export interface AdminConversationListMeta {
  total: number;
  limit: number;
  offset: number;
}

// ─── Notification types ───────────────────────────────────────────────────────

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotificationListMeta {
  total: number;
  limit: number;
  offset: number;
}

// ─── Media types ──────────────────────────────────────────────────────────────

export interface AdminMediaAsset {
  id: string;
  storageProvider: string;
  originalName: string;
  mimeType: string;
  byteSize: string;
  kind: "image" | "document" | "other";
  visibility: "public" | "private";
  width: number | null;
  height: number | null;
  publicUrl: string | null;
  uploadedById: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

interface ApiEnvelope<T> {
  data: T;
}

interface ApiListEnvelope<T> {
  data: T[];
  meta: AdminArticleListMeta;
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
  }
}

export function readCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = "mbv_admin_csrf=";

  for (const entry of document.cookie.split(";")) {
    const cookie = entry.trim();

    if (cookie.startsWith(prefix)) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }

  return null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  csrfToken?: string | null,
  unwrapEnvelope = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | null;
    throw new AdminApiError(
      response.status,
      errorBody?.error?.code ?? "REQUEST_FAILED",
      errorBody?.error?.message ?? "The request could not be completed.",
    );
  }

  return unwrapEnvelope ? (body as ApiEnvelope<T>).data : (body as T);
}

function analyticsQuery(params: object): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }

  return search.toString();
}

async function requestList<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T[]; meta: AdminArticleListMeta }> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  const response = await fetch(`${API_BASE_URL}${path}`, {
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
    throw new AdminApiError(
      response.status,
      errorBody?.error?.code ?? "REQUEST_FAILED",
      errorBody?.error?.message ?? "The request could not be completed.",
    );
  }

  return body as ApiListEnvelope<T>;
}

export const adminApi = {
  // ── Authentication ──────────────────────────────────────────────────────────

  login(email: string, password: string): Promise<AdminSessionData> {
    return request<AdminSessionData>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  me(): Promise<AdminSessionData> {
    return request<AdminSessionData>("/admin/auth/me");
  },

  logout(): Promise<void> {
    return request<void>("/admin/auth/logout", { method: "POST" }, readCsrfToken());
  },

  getCurrentSession(): Promise<AdminSessionData> {
    return request<AdminSessionData>("/admin/auth/me");
  },

  updateCurrentProfile(
    input: { displayName: string; email: string; profileImageUrl?: string | null },
    csrfToken: string,
  ): Promise<AdminSessionData> {
    return request<AdminSessionData>(
      "/admin/auth/me",
      { method: "PATCH", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  updateCurrentPassword(
    input: { currentPassword: string; newPassword: string },
    csrfToken: string,
  ): Promise<{ message: string }> {
    return request<{ message: string }>(
      "/admin/auth/password/change",
      { method: "POST", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  logoutAll(): Promise<void> {
    return request<void>(
      "/admin/auth/logout-all",
      { method: "POST" },
      readCsrfToken(),
    );
  },

  forgotPassword(email: string): Promise<{ message: string }> {
    return request<{ message: string }>("/admin/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token: string, password: string): Promise<{ message: string }> {
    return request<{ message: string }>("/admin/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },

  listAdminAccounts(): Promise<{
    administrators: AdminAdministratorRecord[];
    invitations: AdminInvitationRecord[];
  }> {
    return request<{
      administrators: AdminAdministratorRecord[];
      invitations: AdminInvitationRecord[];
    }>("/admin/staff");
  },

  inviteAdministrator(
    email: string,
    csrfToken: string,
  ): Promise<{ invitation: AdminInvitationRecord; message: string }> {
    return request<{ invitation: AdminInvitationRecord; message: string }>(
      "/admin/staff/invitations",
      { method: "POST", body: JSON.stringify({ email }) },
      csrfToken,
    );
  },

  validateAdminInvitation(token: string): Promise<{
    email: string;
    expiresAt: string;
  }> {
    return request<{ email: string; expiresAt: string }>(
      "/admin/invitations/validate",
      {
      method: "POST",
      body: JSON.stringify({ token }),
      },
    );
  },

  acceptAdminInvitation(input: {
    token: string;
    displayName: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ message: string }> {
    return request<{ message: string }>("/admin/invitations/accept", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  // ── Categories ──────────────────────────────────────────────────────────────

  listCategories(): Promise<AdminCategory[]> {
    return request<AdminCategory[]>("/admin/categories");
  },

  getCategory(id: string): Promise<AdminCategory> {
    return request<AdminCategory>(`/admin/categories/${id}`);
  },

  createCategory(
    input: CreateCategoryInput,
    csrfToken: string,
  ): Promise<AdminCategory> {
    return request<AdminCategory>(
      "/admin/categories",
      { method: "POST", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  updateCategory(
    id: string,
    input: UpdateCategoryInput,
    csrfToken: string,
  ): Promise<AdminCategory> {
    return request<AdminCategory>(
      `/admin/categories/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  reorderCategories(
    items: ReorderCategoryItem[],
    csrfToken: string,
  ): Promise<AdminCategory[]> {
    return request<AdminCategory[]>(
      "/admin/categories/reorder",
      { method: "PATCH", body: JSON.stringify({ items }) },
      csrfToken,
    );
  },

  archiveCategory(id: string, csrfToken: string): Promise<AdminCategory> {
    return request<AdminCategory>(
      `/admin/categories/${id}/archive`,
      { method: "POST" },
      csrfToken,
    );
  },

  restoreCategory(id: string, csrfToken: string): Promise<AdminCategory> {
    return request<AdminCategory>(
      `/admin/categories/${id}/restore`,
      { method: "POST" },
      csrfToken,
    );
  },

  // ── Articles ────────────────────────────────────────────────────────────────

  listArticles(params?: {
    status?: ArticleStatus;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AdminArticle[]; meta: AdminArticleListMeta }> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.limit !== undefined)
      query.set("limit", String(params.limit));
    if (params?.offset !== undefined)
      query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminArticle>(
      `/admin/articles${qs ? `?${qs}` : ""}`,
    );
  },

  getArticle(id: string): Promise<AdminArticle> {
    return request<AdminArticle>(`/admin/articles/${id}`);
  },

  createArticle(
    input: CreateArticleInput,
    csrfToken: string,
  ): Promise<AdminArticle> {
    return request<AdminArticle>(
      "/admin/articles",
      { method: "POST", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  updateArticle(
    id: string,
    input: UpdateArticleInput,
    csrfToken: string,
  ): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  submitArticleForReview(
    id: string,
    csrfToken: string,
  ): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}/submit-review`,
      { method: "POST" },
      csrfToken,
    );
  },

  scheduleArticle(
    id: string,
    scheduledFor: string,
    csrfToken: string,
  ): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}/schedule`,
      { method: "POST", body: JSON.stringify({ scheduledFor }) },
      csrfToken,
    );
  },

  publishArticle(id: string, csrfToken: string): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}/publish`,
      { method: "POST" },
      csrfToken,
    );
  },

  unpublishArticle(id: string, csrfToken: string): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}/unpublish`,
      { method: "POST" },
      csrfToken,
    );
  },

  archiveArticle(id: string, csrfToken: string): Promise<AdminArticle> {
    return request<AdminArticle>(
      `/admin/articles/${id}/archive`,
      { method: "POST" },
      csrfToken,
    );
  },

  deleteArticle(id: string, csrfToken: string): Promise<void> {
    return request<void>(
      `/admin/articles/${id}`,
      { method: "DELETE" },
      csrfToken,
    );
  },

  // ── Magazines ───────────────────────────────────────────────────────────────

  listMagazines(params?: {
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AdminMagazine[]; meta: AdminMagazineListMeta }> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.limit !== undefined)
      query.set("limit", String(params.limit));
    if (params?.offset !== undefined)
      query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminMagazine>(
      `/admin/magazines${qs ? `?${qs}` : ""}`,
    );
  },

  getMagazine(id: string): Promise<AdminMagazine> {
    return request<AdminMagazine>(`/admin/magazines/${id}`);
  },

  createMagazine(
    input: CreateMagazineInput,
    csrfToken: string,
  ): Promise<AdminMagazine> {
    return request<AdminMagazine>(
      "/admin/magazines",
      { method: "POST", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  updateMagazine(
    id: string,
    input: UpdateMagazineInput,
    csrfToken: string,
  ): Promise<AdminMagazine> {
    return request<AdminMagazine>(
      `/admin/magazines/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  publishMagazine(id: string, csrfToken: string): Promise<AdminMagazine> {
    return request<AdminMagazine>(
      `/admin/magazines/${id}/publish`,
      { method: "POST" },
      csrfToken,
    );
  },

  archiveMagazine(id: string, csrfToken: string): Promise<AdminMagazine> {
    return request<AdminMagazine>(
      `/admin/magazines/${id}/archive`,
      { method: "POST" },
      csrfToken,
    );
  },

  restoreMagazine(id: string, csrfToken: string): Promise<AdminMagazine> {
    return request<AdminMagazine>(
      `/admin/magazines/${id}/restore`,
      { method: "POST" },
      csrfToken,
    );
  },

  deleteMagazine(id: string, csrfToken: string): Promise<void> {
    return request<void>(
      `/admin/magazines/${id}`,
      { method: "DELETE" },
      csrfToken,
    );
  },

  listComments(params?: {
    status?: CommentStatus;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AdminComment[]; meta: AdminCommentListMeta }> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.limit !== undefined)
      query.set("limit", String(params.limit));
    if (params?.offset !== undefined)
      query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminComment>(
      `/admin/comments${qs ? `?${qs}` : ""}`,
    );
  },

  moderateComment(
    id: string,
    input: { status: CommentModerationStatus; note?: string | null },
    csrfToken: string,
  ): Promise<AdminComment> {
    return request<AdminComment>(
      `/admin/comments/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      csrfToken,
    );
  },

  deleteComment(id: string, csrfToken: string): Promise<void> {
    return request<void>(
      `/admin/comments/${id}`,
      { method: "DELETE" },
      csrfToken,
    );
  },

  listConversations(params?: {
    status?: ConversationStatus;
    limit?: number;
    offset?: number;
  }): Promise<{
    data: AdminConversationSummary[];
    meta: AdminConversationListMeta;
  }> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.limit !== undefined)
      query.set("limit", String(params.limit));
    if (params?.offset !== undefined)
      query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminConversationSummary>(
      `/admin/messages${qs ? `?${qs}` : ""}`,
    );
  },

  getConversation(id: string): Promise<AdminConversationDetail> {
    return request<AdminConversationDetail>(`/admin/messages/${id}`);
  },

  markConversationRead(id: string, csrfToken: string): Promise<void> {
    return request<void>(
      `/admin/messages/${id}/read`,
      { method: "POST" },
      csrfToken,
    );
  },

  replyToConversation(
    id: string,
    body: string,
    csrfToken: string,
  ): Promise<{
    message: AdminConversationMessage;
    status: ConversationStatus;
    lastMessageAt: string | null;
  }> {
    return request<{
      message: AdminConversationMessage;
      status: ConversationStatus;
      lastMessageAt: string | null;
    }>(
      `/admin/messages/${id}/messages`,
      { method: "POST", body: JSON.stringify({ body }) },
      csrfToken,
    );
  },

  updateConversationStatus(
    id: string,
    status: ConversationStatus,
    csrfToken: string,
  ): Promise<{
    id: string;
    status: ConversationStatus;
    lastMessageAt: string | null;
    closedAt: string | null;
    updatedAt: string;
  }> {
    return request<{
      id: string;
      status: ConversationStatus;
      lastMessageAt: string | null;
      closedAt: string | null;
      updatedAt: string;
    }>(
      `/admin/messages/${id}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      csrfToken,
    );
  },

  // ── Notifications ───────────────────────────────────────────────────────────

  listNotifications(params?: {
    limit?: number;
    offset?: number;
    unread?: boolean;
  }): Promise<{
    data: AdminNotification[];
    meta: { total: number; limit: number; offset: number };
  }> {
    const query = new URLSearchParams();
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.offset !== undefined)
      query.set("offset", String(params.offset));
    if (params?.unread !== undefined)
      query.set("unread", String(params.unread));
    const qs = query.toString();

    return fetch(`${API_BASE_URL}/admin/notifications${qs ? `?${qs}` : ""}`, {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    }).then(async (res) => {
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        const errorBody = body as
          | { error?: { code?: string; message?: string } }
          | null;
        throw new AdminApiError(
          res.status,
          errorBody?.error?.code ?? "REQUEST_FAILED",
          errorBody?.error?.message ?? "The request could not be completed.",
        );
      }

      return body as {
        data: AdminNotification[];
        meta: { total: number; limit: number; offset: number };
      };
    });
  },

  getUnreadNotificationCount(): Promise<{ count: number }> {
    return request<{ count: number }>("/admin/notifications/unread-count");
  },

  markNotificationRead(id: string, csrfToken: string): Promise<void> {
    return request<void>(
      `/admin/notifications/${id}/read`,
      { method: "POST" },
      csrfToken,
    );
  },

  markAllNotificationsRead(
    csrfToken: string,
  ): Promise<{ count: number }> {
    return request<{ count: number }>(
      "/admin/notifications/read-all",
      { method: "POST" },
      csrfToken,
    );
  },

  // ── Dashboard ───────────────────────────────────────────────────────────────

  getDashboardActivity(limit = 12): Promise<AdminDashboardActivity> {
    return request<AdminDashboardActivity>(
      `/admin/dashboard/activity?limit=${limit}`,
    );
  },

  getDashboardOperations(): Promise<AdminDashboardOperations> {
    return request<AdminDashboardOperations>("/admin/dashboard/operations");
  },

  // ── Analytics ───────────────────────────────────────────────────────────────

  getAnalyticsOverview(days: number): Promise<AdminAnalyticsOverview> {
    return request<AdminAnalyticsOverview>(
      `/admin/analytics/overview?days=${days}`,
      {},
      undefined,
      false,
    );
  },

  getAnalyticsTopContent(
    days: number,
    limit = 10,
    options: {
      page?: number;
      metric?: AdminAnalyticsRankingMetric;
      contentType?: AdminAnalyticsContentFilter;
    } = {},
  ): Promise<AdminAnalyticsTopContent> {
    return request<AdminAnalyticsTopContent>(
      `/admin/analytics/top-content?${analyticsQuery({
        days,
        limit,
        ...options,
      })}`,
      {},
      undefined,
      false,
    );
  },

  getAnalyticsTimeSeries(
    params: AdminAnalyticsPeriodQuery,
  ): Promise<AdminAnalyticsTimeSeries> {
    return request<AdminAnalyticsTimeSeries>(
      `/admin/analytics/timeseries?${analyticsQuery(params)}`,
      {},
      undefined,
      false,
    );
  },

  getAnalyticsCategories(
    params: AdminAnalyticsPeriodQuery & {
      page?: number;
      limit?: number;
      sort?: AdminAnalyticsCategorySort;
    },
  ): Promise<AdminAnalyticsCategories> {
    return request<AdminAnalyticsCategories>(
      `/admin/analytics/categories?${analyticsQuery(params)}`,
      {},
      undefined,
      false,
    );
  },

  getAnalyticsRecentContent(
    days: number,
    limit = 6,
  ): Promise<AdminAnalyticsRecentContent> {
    return request<AdminAnalyticsRecentContent>(
      `/admin/analytics/recent-content?days=${days}&limit=${limit}`,
      {},
      undefined,
      false,
    );
  },

  getContentAnalytics(
    contentType: AdminAnalyticsContentType,
    id: string,
    days: number,
  ): Promise<AdminAnalyticsContentDetail> {
    return request<AdminAnalyticsContentDetail>(
      `/admin/analytics/content/${contentType}/${id}?days=${days}`,
      {},
      undefined,
      false,
    );
  },

  // ── Subscriptions ───────────────────────────────────────────────────────────

  listSubscriptions(params?: {
    status?: AdminSubscriptionStatus;
    q?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AdminSubscription[]; meta: AdminArticleListMeta }> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.q) query.set("q", params.q);
    if (params?.category) query.set("category", params.category);
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.offset !== undefined) query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminSubscription>(
      `/admin/subscriptions${qs ? `?${qs}` : ""}`,
    );
  },

  getSubscriptionSummary(): Promise<AdminSubscriptionSummary> {
    return request<AdminSubscriptionSummary>("/admin/subscriptions/summary");
  },

  getSubscriptionHistory(id: string): Promise<AdminSubscriptionEvent[]> {
    return request<AdminSubscriptionEvent[]>(
      `/admin/subscriptions/${id}/history`,
    );
  },

  getSubscriptionActivity(
    limit = 10,
  ): Promise<AdminSubscriptionActivity[]> {
    return request<AdminSubscriptionActivity[]>(
      `/admin/subscriptions/activity?limit=${limit}`,
    );
  },

  // ── Media ────────────────────────────────────────────────────────────────────

  /**
   * Upload a file as a media asset.
   * Uses multipart/form-data so we cannot use the JSON `request` helper.
   * Returns the created AdminMediaAsset record.
   */
  async uploadMedia(
    file: File,
    options: { visibility?: "public" | "private" } = {},
    csrfToken: string,
  ): Promise<AdminMediaAsset> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("visibility", options.visibility ?? "public");

    const headers = new Headers();
    headers.set("Accept", "application/json");
    headers.set("X-CSRF-Token", csrfToken);
    // Do NOT set Content-Type — the browser sets it with the boundary.

    const response = await fetch(`${API_BASE_URL}/admin/media`, {
      method: "POST",
      headers,
      credentials: "include",
      cache: "no-store",
      body: formData,
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const errorBody = body as { error?: { code?: string; message?: string } } | null;
      throw new AdminApiError(
        response.status,
        errorBody?.error?.code ?? "REQUEST_FAILED",
        errorBody?.error?.message ?? "The upload could not be completed.",
      );
    }

    return (body as { data: AdminMediaAsset }).data;
  },

  /**
   * Upload multiple files (up to 20) as media assets in a single request.
   * Uses multipart/form-data with multiple "file" fields.
   * Returns an array of created AdminMediaAsset records.
   */
  async uploadMediaMultiple(
    files: File[],
    options: { visibility?: "public" | "private" } = {},
    csrfToken: string,
  ): Promise<AdminMediaAsset[]> {
    const formData = new FormData();
    for (const file of files) {
      formData.append("file", file);
    }
    formData.append("visibility", options.visibility ?? "public");

    const headers = new Headers();
    headers.set("Accept", "application/json");
    headers.set("X-CSRF-Token", csrfToken);

    const response = await fetch(`${API_BASE_URL}/admin/media/batch`, {
      method: "POST",
      headers,
      credentials: "include",
      cache: "no-store",
      body: formData,
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const errorBody = body as { error?: { code?: string; message?: string } } | null;
      throw new AdminApiError(
        response.status,
        errorBody?.error?.code ?? "REQUEST_FAILED",
        errorBody?.error?.message ?? "The upload could not be completed.",
      );
    }

    return (body as { data: AdminMediaAsset[] }).data;
  },

  listMedia(params?: {
    kind?: "image" | "document" | "other";
    limit?: number;
    offset?: number;
  }): Promise<{ data: AdminMediaAsset[]; meta: { total: number; limit: number; offset: number } }> {
    const query = new URLSearchParams();
    if (params?.kind) query.set("kind", params.kind);
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.offset !== undefined) query.set("offset", String(params.offset));
    const qs = query.toString();
    return requestList<AdminMediaAsset>(`/admin/media${qs ? `?${qs}` : ""}`);
  },

  getMedia(id: string): Promise<AdminMediaAsset & { signedUrl: string | null }> {
    return request<AdminMediaAsset & { signedUrl: string | null }>(`/admin/media/${id}`);
  },

  deleteMedia(id: string, csrfToken: string): Promise<void> {
    return request<void>(`/admin/media/${id}`, { method: "DELETE" }, csrfToken);
  },

  request<T = unknown>(
    path: string,
    options: RequestInit = {},
    csrfToken?: string | null,
  ): Promise<T> {
    return request<T>(path, options, csrfToken ?? null);
  },
};
