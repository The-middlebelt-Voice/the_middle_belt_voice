"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminComment,
  type CommentModerationStatus,
  type CommentStatus,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<CommentStatus, string> = {
  pending: "Pending (hidden)",
  approved: "Visible",
  rejected: "Hidden",
  spam: "Spam (hidden)",
};

const STATUS_COLORS: Record<CommentStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-stone-100 text-stone-600",
  spam: "bg-red-50 text-red-800",
};

const STATUS_FILTERS: Array<{ label: string; value: CommentStatus | "" }> = [
  { label: "All", value: "" },
  { label: "Visible", value: "approved" },
  { label: "Hidden", value: "rejected" },
  { label: "Pending", value: "pending" },
  { label: "Spam", value: "spam" },
];

const buttonClassName =
  "inline-flex min-h-9 items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function actionLabel(status: CommentModerationStatus): string {
  if (status === "approved") return "Comment is now visible on the article.";
  if (status === "rejected") return "Comment hidden from the public article.";
  return "Comment marked as spam and hidden.";
}

export default function CommentsAdminPage() {
  const router = useRouter();

  const [comments, setComments] = useState<AdminComment[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<CommentStatus | "">("");
  const [offset, setOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [pageError, setPageError] = useState("");

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listComments({
        status: statusFilter || undefined,
        limit: PAGE_SIZE,
        offset,
      })
      .then(({ data, meta }) => {
        if (cancelled) return;
        setComments(data);
        setTotal(meta.total);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }

        setPageError(
          error instanceof AdminApiError && error.status === 403
            ? "You do not have permission to moderate comments."
            : error instanceof Error
              ? error.message
              : "Comments could not be loaded.",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [offset, reloadKey, router, statusFilter]);

  function handleFilterChange(value: CommentStatus | "") {
    setIsLoading(true);
    setPageError("");
    setStatusFilter(value);
    setOffset(0);
    setActionError("");
    setSuccessMessage("");
    setConfirmDeleteId(null);
  }

  function handleOffsetChange(nextOffset: number) {
    setIsLoading(true);
    setPageError("");
    setOffset(Math.max(0, nextOffset));
  }

  function handleRetryLoad() {
    setIsLoading(true);
    setPageError("");
    setReloadKey((value) => value + 1);
  }

  function removeFromCurrentView(comment: AdminComment) {
    const isLastItemOnPage = comments.length === 1 && offset > 0;

    setComments((current) =>
      current.filter((item) => item.id !== comment.id),
    );
    setTotal((current) => Math.max(0, current - 1));

    if (isLastItemOnPage) {
      handleOffsetChange(offset - PAGE_SIZE);
    }
  }

  async function handleModerate(
    comment: AdminComment,
    status: CommentModerationStatus,
  ) {
    setActionError("");
    setSuccessMessage("");
    setConfirmDeleteId(null);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      return;
    }

    setActionPending(comment.id);

    try {
      const updated = await adminApi.moderateComment(
        comment.id,
        {
          status,
          note: noteDrafts[comment.id]?.trim() || null,
        },
        csrfToken,
      );

      if (statusFilter && statusFilter !== updated.status) {
        removeFromCurrentView(updated);
      } else {
        setComments((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
      }

      setSuccessMessage(actionLabel(status));
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setActionError(
        error instanceof Error ? error.message : "Moderation failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  async function handleDelete(comment: AdminComment) {
    setActionError("");
    setSuccessMessage("");

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      return;
    }

    setActionPending(comment.id);

    try {
      await adminApi.deleteComment(comment.id, csrfToken);
      removeFromCurrentView(comment);
      setConfirmDeleteId(null);
      setSuccessMessage("Comment deleted permanently.");
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setActionError(
        error instanceof Error ? error.message : "Delete failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isActionPending = (commentId: string) =>
    actionPending === commentId;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Reader comments
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">
            Comments appear publicly as soon as readers submit them. Hide a
            comment to remove it from the article, or unhide it to publish it
            again. Internal notes are never shown publicly.
          </p>
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Dashboard
        </Link>
      </div>

      <div
        className="mb-6 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filter comments by moderation status"
      >
        {STATUS_FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handleFilterChange(option.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              statusFilter === option.value
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {pageError ? (
        <div
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800"
          role="alert"
        >
          <p>{pageError}</p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      {actionError ? (
        <p
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {actionError}
        </p>
      ) : null}

      {successMessage ? (
        <p
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
          role="status"
        >
          {successMessage}
        </p>
      ) : null}

      {isLoading ? (
        <div className="space-y-3" role="status" aria-live="polite">
          <span className="sr-only">Loading reader comments…</span>
          <div className="h-40 skeleton-shimmer rounded-xl" />
          <div className="h-40 skeleton-shimmer rounded-xl" />
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-600">
          {statusFilter
            ? `No ${STATUS_LABELS[statusFilter].toLowerCase()} comments.`
            : "No reader comments have been submitted yet."}
        </div>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => {
            const pending = isActionPending(comment.id);
            const confirmingDelete = confirmDeleteId === comment.id;

            return (
              <li
                key={comment.id}
                className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-stone-900">
                        {comment.authorName}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide ${STATUS_COLORS[comment.status]}`}
                      >
                        {STATUS_LABELS[comment.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {formatDate(comment.createdAt)}
                      {comment.moderatedAt
                        ? ` · Moderated ${formatDate(comment.moderatedAt)}`
                        : ""}
                    </p>
                  </div>

                  <div className="text-right text-xs text-stone-500">
                    {comment.article ? (
                      comment.article.status === "published" ? (
                        <a
                          href={`/news/${comment.article.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-950"
                        >
                          {comment.article.title}
                        </a>
                      ) : (
                        <span>
                          {comment.article.title} ({comment.article.status})
                        </span>
                      )
                    ) : (
                      <span>Article unavailable</span>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-stone-800">
                  {comment.body}
                </p>

                {comment.moderationNote ? (
                  <p className="mt-3 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
                    <span className="font-semibold">Internal note:</span>{" "}
                    {comment.moderationNote}
                  </p>
                ) : null}

                <div className="mt-4">
                  <label
                    htmlFor={`comment-note-${comment.id}`}
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Internal moderation note (optional)
                  </label>
                  <textarea
                    id={`comment-note-${comment.id}`}
                    value={
                      noteDrafts[comment.id] ??
                      comment.moderationNote ??
                      ""
                    }
                    onChange={(event) =>
                      setNoteDrafts((current) => ({
                        ...current,
                        [comment.id]: event.target.value,
                      }))
                    }
                    maxLength={500}
                    rows={2}
                    disabled={pending}
                    className="mt-1 min-h-16 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm focus:border-emerald-700 focus:outline-none disabled:bg-stone-100"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {comment.visibility === "visible" ? (
                    <button
                      type="button"
                      onClick={() => handleModerate(comment, "rejected")}
                      disabled={pending}
                      className={`${buttonClassName} border-stone-300 bg-white text-stone-700 hover:bg-stone-50`}
                    >
                      {pending ? "Working…" : "Hide comment"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleModerate(comment, "approved")}
                      disabled={pending}
                      className={`${buttonClassName} border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100`}
                    >
                      {pending
                        ? "Working…"
                        : comment.status === "pending"
                          ? "Publish comment"
                          : "Unhide comment"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleModerate(comment, "spam")}
                    disabled={pending || comment.status === "spam"}
                    className={`${buttonClassName} border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100`}
                  >
                    Mark as spam
                  </button>

                  {confirmingDelete ? (
                    <span className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-2 py-1">
                      <span className="text-xs font-medium text-red-900">
                        Delete permanently?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment)}
                        disabled={pending}
                        className={`${buttonClassName} border-red-300 bg-white text-red-800 hover:bg-red-100`}
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={`${buttonClassName} border-transparent bg-transparent text-stone-600 hover:bg-stone-100`}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(comment.id)}
                      disabled={pending}
                      className={`${buttonClassName} border-red-200 bg-white text-red-700 hover:bg-red-50`}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && total > 0 ? (
        <nav
          aria-label="Comment pages"
          className="mt-6 flex items-center justify-between gap-4 text-sm text-stone-600"
        >
          <button
            type="button"
            onClick={() => handleOffsetChange(offset - PAGE_SIZE)}
            disabled={offset === 0}
            className="inline-flex min-h-9 items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages} · {total} total
          </span>
          <button
            type="button"
            onClick={() => handleOffsetChange(offset + PAGE_SIZE)}
            disabled={page >= totalPages}
            className="inline-flex min-h-9 items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      ) : null}
    </main>
  );
}
