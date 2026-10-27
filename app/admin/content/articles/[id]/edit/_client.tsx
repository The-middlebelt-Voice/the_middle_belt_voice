"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminArticle,
  type AdminCategory,
  type ArticleFormat,
  type ArticleStatus,
} from "@/lib/admin-api";
import { MediaPicker } from "../../_media-picker";

const FORMAT_OPTIONS: Array<{ value: ArticleFormat; label: string }> = [
  { value: "news", label: "News" },
  { value: "feature", label: "Feature" },
  { value: "opinion", label: "Opinion" },
  { value: "analysis", label: "Analysis" },
  { value: "interview", label: "Interview" },
  { value: "sponsored", label: "Sponsored" },
];

const STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: "Draft",
  review: "Under review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};

const STATUS_COLORS: Record<ArticleStatus, string> = {
  draft: "bg-stone-100 text-stone-600",
  review: "bg-amber-50 text-amber-700",
  scheduled: "bg-blue-50 text-blue-700",
  published: "bg-emerald-50 text-emerald-800",
  archived: "bg-stone-100 text-stone-400",
};

interface Props {
  id: string;
}

export default function EditArticleClient({ id }: Props) {
  const router = useRouter();

  const [article, setArticle] = useState<AdminArticle | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [format, setFormat] = useState<ArticleFormat>("news");
  const [categoryId, setCategoryId] = useState("");
  const [byline, setByline] = useState("");
  const [tags, setTags] = useState("");
  const [editorialNotes, setEditorialNotes] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [featuredMediaId, setFeaturedMediaId] = useState<string | null>(null);

  const [scheduledFor, setScheduledFor] = useState("");
  const [showScheduleForm, setShowScheduleForm] = useState(false);

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const initializedRef = useRef(false);

  const applyArticle = useCallback((data: AdminArticle) => {
    setArticle(data);
    setTitle(data.title);
    setSlug(data.slug);
    setExcerpt(data.excerpt ?? "");
    setBody(data.body);
    setFormat(data.format);
    setCategoryId(data.category?.id ?? "");
    setByline(data.byline ?? "");
    setTags(data.tags.map((t) => t.name).join(", "));
    setEditorialNotes(data.editorialNotes ?? "");
    setSeoTitle(data.seoTitle ?? "");
    setSeoDescription(data.seoDescription ?? "");
    setCanonicalUrl(data.canonicalUrl ?? "");
    setFeaturedMediaId(data.featuredMedia?.id ?? null);
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    Promise.all([adminApi.getArticle(id), adminApi.listCategories()])
      .then(([articleData, categoryData]) => {
        applyArticle(articleData);
        setCategories(categoryData);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "Article could not be loaded.",
        );
        setIsLoading(false);
      });
  }, [id, applyArticle, router]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccessMsg("");
    setIsSaving(true);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setFormError("Session expired. Please sign in again.");
      setIsSaving(false);
      return;
    }

    const tagList = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const updated = await adminApi.updateArticle(
        id,
        {
          title: title.trim(),
          slug: slug.trim() || undefined,
          excerpt: excerpt.trim() || null,
          body: body.trim(),
          format,
          categoryId,
          byline: byline.trim() || null,
          tags: tagList,
          featuredMediaId,
          editorialNotes: editorialNotes.trim() || null,
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          canonicalUrl: canonicalUrl.trim() || null,
        },
        csrfToken,
      );
      applyArticle(updated);
      setSuccessMsg("Changes saved.");
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Save failed.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStatusAction(
    action: (id: string, csrf: string) => Promise<AdminArticle>,
    label: string,
  ) {
    setActionError("");
    setSuccessMsg("");
    setActionPending(label);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await action(id, csrfToken);
      applyArticle(updated);
      setSuccessMsg(
        label === "publish"
          ? "Article published."
          : label === "unpublish"
            ? "Article unpublished."
            : label === "archive"
              ? "Article archived."
              : "Article submitted for review.",
      );
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setActionError(
        error instanceof Error ? error.message : "Action failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  async function handleSchedule() {
    if (!scheduledFor) return;

    setActionError("");
    setSuccessMsg("");
    setActionPending("schedule");

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await adminApi.scheduleArticle(
        id,
        new Date(scheduledFor).toISOString(),
        csrfToken,
      );
      applyArticle(updated);
      setSuccessMsg("Article scheduled.");
      setShowScheduleForm(false);
      setScheduledFor("");
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setActionError(
        error instanceof Error ? error.message : "Scheduling failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <p className="text-sm text-stone-500" role="status">
          Loading article…
        </p>
      </main>
    );
  }

  if (loadError || !article) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {loadError || "Article not found."}
        </p>
        <a
          href="/admin/content/articles"
          className="mt-4 inline-block text-sm font-medium text-emerald-800 underline underline-offset-4 hover:text-emerald-900"
        >
          ← Back to articles
        </a>
      </main>
    );
  }

  const canEdit = article.status !== "archived";

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Edit article
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[article.status]}`}
            >
              {STATUS_LABELS[article.status]}
            </span>
            {article.publishedAt ? (
              <span className="text-xs text-stone-400">
                Published {new Date(article.publishedAt).toLocaleDateString()}
              </span>
            ) : article.scheduledFor ? (
              <span className="text-xs text-stone-400">
                Scheduled for{" "}
                {new Date(article.scheduledFor).toLocaleString()}
              </span>
            ) : null}
          </div>
        </div>
        <a
          href="/admin/content/articles"
          className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          ← Articles
        </a>
      </div>

      {/* Status actions */}
      <section
        aria-labelledby="status-actions"
        className="mb-6 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <h2
          id="status-actions"
          className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500"
        >
          Publication actions
        </h2>

        {actionError ? (
          <p
            className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {actionError}
          </p>
        ) : null}

        {successMsg ? (
          <p
            className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {successMsg}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {article.status === "draft" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.submitArticleForReview(i, csrf),
                  "submit",
                )
              }
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "submit" ? "Submitting…" : "Submit for review"}
            </button>
          )}

          {(article.status === "draft" ||
            article.status === "review" ||
            article.status === "scheduled") && (
            <>
              <button
                type="button"
                disabled={!!actionPending}
                onClick={() =>
                  handleStatusAction(
                    (i, csrf) => adminApi.publishArticle(i, csrf),
                    "publish",
                  )
                }
                className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionPending === "publish" ? "Publishing…" : "Publish now"}
              </button>

              <button
                type="button"
                disabled={!!actionPending}
                onClick={() => setShowScheduleForm((v) => !v)}
                className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Schedule
              </button>
            </>
          )}

          {article.status === "published" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.unpublishArticle(i, csrf),
                  "unpublish",
                )
              }
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "unpublish" ? "Unpublishing…" : "Unpublish"}
            </button>
          )}

          {article.status !== "archived" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.archiveArticle(i, csrf),
                  "archive",
                )
              }
              className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-500 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "archive" ? "Archiving…" : "Archive"}
            </button>
          )}
        </div>

        {showScheduleForm && (
          <div className="mt-4 flex items-end gap-3">
            <div className="flex-1">
              <label
                htmlFor="schedule-datetime"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Schedule for (your local time)
              </label>
              <input
                id="schedule-datetime"
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
              />
            </div>
            <button
              type="button"
              disabled={!scheduledFor || actionPending === "schedule"}
              onClick={handleSchedule}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "schedule" ? "Scheduling…" : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setShowScheduleForm(false)}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Cancel
            </button>
          </div>
        )}
      </section>

      {/* Edit form */}
      <form onSubmit={handleSave} className="space-y-6" noValidate>
        {formError ? (
          <p
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {formError}
          </p>
        ) : null}

        {!canEdit ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            This article is archived and cannot be edited. Restore it first.
          </p>
        ) : null}

        {/* Core fields */}
        <section
          aria-labelledby="edit-core-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="edit-core-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Core details
          </h2>

          <div className="mb-4">
            <label
              htmlFor="edit-title"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              maxLength={300}
              disabled={!canEdit}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="edit-slug"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              URL slug
            </label>
            <input
              id="edit-slug"
              type="text"
              maxLength={320}
              disabled={!canEdit}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-format"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Format
              </label>
              <select
                id="edit-format"
                disabled={!canEdit}
                value={format}
                onChange={(e) => setFormat(e.target.value as ArticleFormat)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
              >
                {FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-category"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Category <span aria-hidden="true">*</span>
              </label>
              <select
                id="edit-category"
                disabled={!canEdit}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {!c.isActive ? " (archived)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="edit-byline"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Byline
            </label>
            <input
              id="edit-byline"
              type="text"
              maxLength={160}
              disabled={!canEdit}
              value={byline}
              onChange={(e) => setByline(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>
        </section>

        {/* Content */}
        <section
          aria-labelledby="edit-content-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="edit-content-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Content
          </h2>

          <div className="mb-4">
            <label
              htmlFor="edit-excerpt"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Excerpt
            </label>
            <textarea
              id="edit-excerpt"
              rows={3}
              maxLength={2000}
              disabled={!canEdit}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div>
            <label
              htmlFor="edit-body"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Body
              <span className="ml-1 font-normal text-stone-400">
                (HTML: h2–h4, p, strong, em, a, ul, ol, blockquote, img,
                code…)
              </span>
            </label>
            <textarea
              id="edit-body"
              rows={18}
              disabled={!canEdit}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs text-stone-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>
        </section>

        {/* Tags */}
        <section
          aria-labelledby="edit-tags-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="edit-tags-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Tags
          </h2>
          <label
            htmlFor="edit-tags"
            className="mb-1.5 block text-xs font-semibold text-stone-700"
          >
            Tags (comma-separated, max 10)
          </label>
          <input
            id="edit-tags"
            type="text"
            disabled={!canEdit}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
          />
        </section>

        {/* SEO */}
        <section
          aria-labelledby="edit-seo-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="edit-seo-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            SEO &amp; canonical
          </h2>

          <div className="mb-4">
            <label
              htmlFor="edit-seo-title"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              SEO title (max 70 chars)
            </label>
            <input
              id="edit-seo-title"
              type="text"
              maxLength={70}
              disabled={!canEdit}
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="edit-seo-desc"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              SEO description (max 180 chars)
            </label>
            <textarea
              id="edit-seo-desc"
              rows={2}
              maxLength={180}
              disabled={!canEdit}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full resize-none rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div>
            <label
              htmlFor="edit-canonical"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Canonical URL
            </label>
            <input
              id="edit-canonical"
              type="url"
              maxLength={2048}
              disabled={!canEdit}
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>
        </section>

        {/* Editorial notes */}
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500">
            Featured media
          </h2>
          <MediaPicker
            label="Featured image / media"
            value={featuredMediaId}
            onChange={setFeaturedMediaId}
          />
        </section>

        <section
          aria-labelledby="notes-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="notes-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Editorial notes (admin-only)
          </h2>
          <textarea
            id="article-editorial-notes"
            aria-label="Editorial notes"
            rows={4}
            maxLength={20000}
            value={editorialNotes}
            onChange={(e) => setEditorialNotes(e.target.value)}
            className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
            placeholder="Internal notes visible only to editorial staff…"
          />
        </section>

        {/* Save */}
        {canEdit && (
          <div className="flex flex-wrap gap-3 pb-6">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {isSaving ? "Saving…" : "Save changes"}
            </button>
            <a
              href="/admin/content/articles"
              className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Back
            </a>
          </div>
        )}
      </form>
    </main>
  );
}
