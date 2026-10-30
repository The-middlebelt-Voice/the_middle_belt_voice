"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import {
  fetchArticleInteractions,
  likeArticle,
  ReaderApiError,
  submitArticleComment,
  unlikeArticle,
  type ArticleInteractions,
} from "@/lib/reader-api";

const COMMENT_PAGE_SIZE = 10;

interface ReaderInteractionsProps {
  articleSlug: string;
}

interface FieldErrors {
  authorName?: string;
  body?: string;
}

function formatCommentDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ReaderApiError || error instanceof Error) {
    return error.message;
  }

  return fallback;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function ReaderInteractions({ articleSlug }: ReaderInteractionsProps) {
  const [interactions, setInteractions] =
    useState<ArticleInteractions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [likeError, setLikeError] = useState("");
  const [isLikePending, setIsLikePending] = useState(false);
  const likesRef = useRef<ArticleInteractions["likes"] | null>(null);
  const confirmedLikesRef = useRef<ArticleInteractions["likes"] | null>(null);
  const likeIntentRef = useRef<boolean | null>(null);
  const likeInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");

  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    fetchArticleInteractions(articleSlug, {
      page: 1,
      limit: COMMENT_PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (isActive) {
          setInteractions(data);
          likesRef.current = data.likes;
          confirmedLikesRef.current = data.likes;
        }
      })
      .catch((error: unknown) => {
        if (!isActive || isAbortError(error)) {
          return;
        }

        setLoadError(
          errorMessage(
            error,
            "Reader interactions could not be loaded. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [articleSlug, reloadKey]);

  function applyLikes(next: ArticleInteractions["likes"]) {
    likesRef.current = next;

    if (isMountedRef.current) {
      setInteractions((current) =>
        current ? { ...current, likes: next } : current,
      );
    }
  }

  async function flushLikeIntent() {
    if (likeInFlightRef.current) {
      return;
    }

    likeInFlightRef.current = true;
    setIsLikePending(true);

    try {
      while (likeIntentRef.current !== null) {
        const intent = likeIntentRef.current;
        likeIntentRef.current = null;

        try {
          const summary = intent
            ? await likeArticle(articleSlug)
            : await unlikeArticle(articleSlug);

          confirmedLikesRef.current = summary;

          // A newer click arrived while this request was in flight. Keep the
          // optimistic state and send the latest intent instead of letting a
          // stale response overwrite it.
          if (likeIntentRef.current === null) {
            applyLikes(summary);
            if (isMountedRef.current) {
              setLikeError("");
            }
          }
        } catch (error: unknown) {
          if (likeIntentRef.current === null) {
            const confirmed = confirmedLikesRef.current;

            if (confirmed) {
              applyLikes(confirmed);
            }

            if (isMountedRef.current) {
              setLikeError(
                errorMessage(
                  error,
                  "Your like could not be updated. Try again.",
                ),
              );
            }

            break;
          }
        }
      }
    } finally {
      likeInFlightRef.current = false;

      if (isMountedRef.current) {
        setIsLikePending(false);
      }

      if (likeIntentRef.current !== null) {
        void flushLikeIntent();
      }
    }
  }

  function handleRetryLoad() {
    setIsLoading(true);
    setLoadError("");
    setInteractions(null);
    likesRef.current = null;
    confirmedLikesRef.current = null;
    likeIntentRef.current = null;
    setReloadKey((value) => value + 1);
  }

  function handleLikeToggle() {
    const current = likesRef.current;

    // If interactions failed to load, default to unliked state (count: 0)
    // and attempt to like. The server will return the actual state.
    const fallback: ArticleInteractions["likes"] = { count: 0, liked: false };
    const base = current ?? fallback;

    const desiredLiked = !base.liked;
    const optimistic = {
      liked: desiredLiked,
      count: Math.max(0, base.count + (desiredLiked ? 1 : -1)),
    };

    setLikeError("");
    applyLikes(optimistic);
    likeIntentRef.current = desiredLiked;
    void flushLikeIntent();
  }

  async function handleLoadMore() {
    if (!interactions || isLoadingMore) {
      return;
    }

    const nextPage = interactions.comments.meta.page + 1;
    setLoadMoreError("");
    setIsLoadingMore(true);

    try {
      const data = await fetchArticleInteractions(articleSlug, {
        page: nextPage,
        limit: COMMENT_PAGE_SIZE,
      });

      setInteractions((current) => {
        if (!current) {
          return data;
        }

        const existingIds = new Set(
          current.comments.items.map((comment) => comment.id),
        );
        const newItems = data.comments.items.filter(
          (comment) => !existingIds.has(comment.id),
        );

        return {
          ...current,
          comments: {
            items: [...current.comments.items, ...newItems],
            meta: data.comments.meta,
          },
        };
      });
    } catch (error: unknown) {
      setLoadMoreError(
        errorMessage(error, "More comments could not be loaded."),
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  function validateComment(): boolean {
    const nextErrors: FieldErrors = {};
    const trimmedName = authorName.trim();
    const trimmedBody = body.trim();

    if (!trimmedName) {
      nextErrors.authorName = "Enter a name to display with your comment.";
    } else if (trimmedName.length > 120) {
      nextErrors.authorName = "Names must be 120 characters or fewer.";
    }

    if (!trimmedBody) {
      nextErrors.body = "Write a comment before submitting.";
    } else if (trimmedBody.length > 5000) {
      nextErrors.body = "Comments must be 5,000 characters or fewer.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleCommentSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSubmitError("");
    setSuccessMessage("");

    if (!validateComment() || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitArticleComment(articleSlug, {
        authorName: authorName.trim(),
        body: body.trim(),
        website,
      });

      const submittedComment = result.comment;

      if (submittedComment) {
        setInteractions((current) => {
          if (!current) {
            return current;
          }

          if (
            current.comments.items.some(
              (comment) => comment.id === submittedComment.id,
            )
          ) {
            return current;
          }

          const total = current.comments.meta.total + 1;
          const pageSize = Math.max(1, current.comments.meta.pageSize);

          return {
            ...current,
            comments: {
              items: [...current.comments.items, submittedComment],
              meta: {
                ...current.comments.meta,
                total,
                totalPages: Math.ceil(total / pageSize),
              },
            },
          };
        });
      }

      setBody("");
      setWebsite("");
      setFieldErrors({});
      setSuccessMessage(result.message);
    } catch (error: unknown) {
      setSubmitError(
        errorMessage(
          error,
          "Your comment could not be submitted. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const likeCount = interactions?.likes.count ?? 0;
  const liked = interactions?.likes.liked ?? false;
  const comments = interactions?.comments.items ?? [];
  const commentMeta = interactions?.comments.meta;
  const hasMoreComments =
    commentMeta !== undefined && commentMeta.page < commentMeta.totalPages;

  return (
    <section
      aria-labelledby="reader-interactions-heading"
      className="border-t border-line bg-mist/40"
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
              Reader conversation
            </p>
            <h2
              id="reader-interactions-heading"
              className="mt-2 font-editorial text-3xl font-semibold text-midnight"
            >
              Join the discussion
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-muted">
              No account is needed. New comments appear immediately, and the
              editorial team can hide any comment that breaks our guidelines.
              Your anonymous reader cookie remembers your like and helps
              prevent duplicate submissions.
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={handleLikeToggle}
              disabled={isLoading || isLikePending}
              aria-pressed={liked}
              aria-busy={isLikePending}
              className="btn-transition inline-flex min-h-11 items-center gap-2.5 rounded-full border border-midnight/20 bg-white px-5 py-2.5 text-sm font-semibold text-midnight shadow-sm hover:border-midnight/40 hover:bg-mist focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              {/* Heart icon — transitions color; plays like-pop when liked */}
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill={liked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.5"
                className={[
                  "like-icon size-4",
                  liked ? "text-accent is-liked" : "text-slate-muted",
                ].join(" ")}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z"
                />
              </svg>
              {liked ? "Liked" : "Like this article"}
              <span
                className="rounded-full bg-mist px-2 py-0.5 text-xs tabular-nums text-slate-muted"
                aria-label={`${likeCount} ${likeCount === 1 ? "like" : "likes"}`}
              >
                {likeCount}
              </span>
              {isLikePending ? (
                <span className="sr-only">Updating like…</span>
              ) : null}
            </button>
            {likeError ? (
              <p
                className="animate-fade-in mt-2 max-w-64 text-right text-xs text-accent"
                role="alert"
              >
                {likeError}
              </p>
            ) : null}
          </div>
        </div>

        <form
          onSubmit={handleCommentSubmit}
              noValidate
              className="mt-8 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"
            >
              <h3 className="font-editorial text-xl font-semibold text-midnight">
                Leave a comment
              </h3>
              <p className="mt-1 text-sm text-slate-muted">
                Your comment will be published immediately. Do not include
                private or sensitive information.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field
                  label="Display name"
                  htmlFor="reader-comment-name"
                  error={fieldErrors.authorName}
                  hint="Shown publicly with your comment."
                >
                  <Input
                    id="reader-comment-name"
                    name="authorName"
                    value={authorName}
                    onChange={(event) => setAuthorName(event.target.value)}
                    autoComplete="nickname"
                    maxLength={120}
                    required
                    aria-invalid={Boolean(fieldErrors.authorName)}
                    aria-describedby={
                      fieldErrors.authorName
                        ? "reader-comment-name-error"
                        : "reader-comment-name-hint"
                    }
                  />
                </Field>

                <div
                  className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
                  aria-hidden="true"
                >
                  <label htmlFor="reader-comment-website">Website</label>
                  <input
                    id="reader-comment-website"
                    name="website"
                    type="text"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="hidden sm:block" aria-hidden="true" />
              </div>

              <Field
                label="Comment"
                htmlFor="reader-comment-body"
                error={fieldErrors.body}
                className="mt-4"
                hint={`${body.length.toLocaleString()} / 5,000 characters`}
              >
                <Textarea
                  id="reader-comment-body"
                  name="body"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={5000}
                  required
                  aria-invalid={Boolean(fieldErrors.body)}
                  aria-describedby={
                    fieldErrors.body
                      ? "reader-comment-body-error"
                      : "reader-comment-body-hint"
                  }
                />
              </Field>

              {submitError ? (
                <p
                  className="animate-fade-in mt-4 rounded-lg border border-error/20 bg-error-soft px-3 py-2 text-sm text-error"
                  role="alert"
                >
                  {submitError}
                </p>
              ) : null}

              {successMessage ? (
                <p
                  className="animate-fade-in mt-4 rounded-lg border border-midnight/15 bg-mist px-3 py-2 text-sm text-charcoal"
                  role="status"
                >
                  {successMessage}
                </p>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting…" : "Submit comment"}
                </Button>
                <p className="text-xs leading-relaxed text-slate-muted">
                  Comments are moderated. Abuse may be removed.
                </p>
              </div>
            </form>

            <div className="mt-10">
              <h3 className="font-editorial text-2xl font-semibold text-midnight">
                Reader comments
                {commentMeta ? (
                  <span className="ml-2 align-middle text-sm font-normal tabular-nums text-slate-muted">
                    ({commentMeta.total})
                  </span>
                ) : null}
              </h3>

              {isLoading ? (
                <div className="mt-4 space-y-3" role="status" aria-live="polite">
                  <span className="sr-only">Loading reader interactions…</span>
                  <div className="skeleton-shimmer h-24 rounded-xl" />
                  <div className="skeleton-shimmer h-32 rounded-xl" />
                </div>
              ) : loadError ? (
                <div
                  className="animate-fade-in mt-4 rounded-xl border border-error/20 bg-white p-5"
                  role="alert"
                >
                  <p className="text-sm text-error">{loadError}</p>
                  <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={handleRetryLoad}
                  >
                    Try again
                  </Button>
                </div>
              ) : comments.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-midnight/20 bg-white p-6 text-sm text-slate-muted">
                  No comments have been published yet. Be the first to join the
                  conversation.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white px-5 sm:px-6">
                  {comments.map((comment) => (
                    <li key={comment.id} className="py-5">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <p className="text-sm font-semibold text-midnight">
                          {comment.authorName}
                        </p>
                        <time
                          dateTime={comment.createdAt}
                          className="text-xs text-slate-muted"
                        >
                          {formatCommentDate(comment.createdAt)}
                        </time>
                      </div>
                      <p className="mt-2 whitespace-pre-line break-words text-pretty leading-relaxed text-charcoal">
                        {comment.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {loadMoreError ? (
                <p className="animate-fade-in mt-4 text-sm text-error" role="alert">
                  {loadMoreError}
                </p>
              ) : null}

              {hasMoreComments ? (
                <Button
                  variant="secondary"
                  className="mt-5"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                >
                  {isLoadingMore ? "Loading…" : "Load more comments"}
                </Button>
              ) : null}
            </div>
      </div>
    </section>
  );
}
