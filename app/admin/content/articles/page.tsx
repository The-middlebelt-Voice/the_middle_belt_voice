"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminArticle,
  type ArticleStatus,
} from "@/lib/admin-api";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirm-dialog";
import { useDeleteContent } from "@/app/admin/_components/use-delete-content";
import { CreateArticleModal } from "./new/_create-modal";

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

const PAGE_SIZE = 20;

const STATUS_FILTER_OPTIONS: Array<{
  label: string;
  value: ArticleStatus | "";
}> = [
  { label: "All", value: "" },
  { label: "Drafts", value: "draft" },
  { label: "Under review", value: "review" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Published", value: "published" },
  { label: "Archived", value: "archived" },
];

interface FetchParams {
  status: ArticleStatus | "";
  offset: number;
}

export default function ArticlesPage() {
  const router = useRouter();

  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [total, setTotal] = useState(0);
  const [currentParams, setCurrentParams] = useState<FetchParams>({
    status: "",
    offset: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Derived display values from currentParams
  const { status: statusFilter, offset } = currentParams;

  // The effect watches currentParams and fires whenever it changes
  useEffect(() => {
    let cancelled = false;

    adminApi
      .listArticles({
        status: currentParams.status || undefined,
        limit: PAGE_SIZE,
        offset: currentParams.offset,
      })
      .then(({ data, meta }) => {
        if (cancelled) return;
        setArticles(data);
        setTotal(meta.total);
        setIsLoading(false);
        setPageError("");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setIsLoading(false);
        setPageError(
          error instanceof Error
            ? error.message
            : "Articles could not be loaded.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [currentParams, router]);

  function handleStatusFilterChange(value: ArticleStatus | "") {
    setIsLoading(true);
    setCurrentParams({ status: value, offset: 0 });
  }

  function handlePageChange(newOffset: number) {
    setIsLoading(true);
    setCurrentParams((prev) => ({ ...prev, offset: newOffset }));
  }

  async function handleAction(
    articleId: string,
    action: (id: string, csrf: string) => Promise<AdminArticle>,
  ) {
    setActionError("");
    setActionPending(articleId);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await action(articleId, csrfToken);
      setArticles((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a)),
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

  const {
    deleteTarget,
    isDeleting,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useDeleteContent({
    onDeleted: (target) => {
      setArticles((prev) => prev.filter((a) => a.id !== target.id));
      setTotal((prev) => Math.max(0, prev - 1));
    },
  });

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Articles
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            New article
          </button>
          <a
            href="/admin/content/categories"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Categories
          </a>
          <a
            href="/admin"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Dashboard
          </a>
        </div>
      </div>

      {/* Status filter */}
      <div
        className="mb-6 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filter by status"
      >
        {STATUS_FILTER_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() =>
              handleStatusFilterChange(option.value as ArticleStatus | "")
            }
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
        <p
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {pageError}
        </p>
      ) : null}

      {actionError ? (
        <p
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {actionError}
        </p>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-stone-500" role="status">
          Loading articles…
        </p>
      ) : articles.length === 0 ? (
        <p className="text-sm text-stone-500">
          {statusFilter
            ? `No ${STATUS_LABELS[statusFilter].toLowerCase()} articles.`
            : "No articles yet. Create the first one."}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50">
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Title
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Format
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-stone-500"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {articles.map((article) => (
                  <tr key={article.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <div className="max-w-[280px]">
                        <p className="truncate font-medium text-stone-900">
                          {article.title}
                        </p>
                        <p className="truncate text-xs text-stone-400">
                          /{article.slug}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="truncate text-stone-600">
                        {article.category?.name ?? (
                          <span className="italic text-stone-400">None</span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 capitalize text-stone-600">
                      {article.format}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[article.status]}`}
                      >
                        {STATUS_LABELS[article.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-500">
                      {article.publishedAt
                        ? new Date(article.publishedAt).toLocaleDateString()
                        : article.scheduledFor
                          ? `Sched. ${new Date(article.scheduledFor).toLocaleDateString()}`
                          : new Date(article.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <a
                          href={`/admin/content/articles/${article.id}/edit`}
                          className="rounded px-2 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                        >
                          Edit
                        </a>
                        {article.status === "draft" && (
                          <button
                            type="button"
                            disabled={actionPending === article.id}
                            onClick={() =>
                              handleAction(article.id, (aid, csrf) =>
                                adminApi.submitArticleForReview(aid, csrf),
                              )
                            }
                            className="rounded px-2 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Submit
                          </button>
                        )}
                        {(article.status === "draft" ||
                          article.status === "review" ||
                          article.status === "scheduled") && (
                          <button
                            type="button"
                            disabled={actionPending === article.id}
                            onClick={() =>
                              handleAction(article.id, (aid, csrf) =>
                                adminApi.publishArticle(aid, csrf),
                              )
                            }
                            className="rounded px-2 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Publish
                          </button>
                        )}
                        {article.status === "published" && (
                          <button
                            type="button"
                            disabled={actionPending === article.id}
                            onClick={() =>
                              handleAction(article.id, (aid, csrf) =>
                                adminApi.unpublishArticle(aid, csrf),
                              )
                            }
                            className="rounded px-2 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Unpublish
                          </button>
                        )}
                        {article.status !== "archived" && (
                          <button
                            type="button"
                            disabled={actionPending === article.id}
                            onClick={() =>
                              handleAction(article.id, (aid, csrf) =>
                                adminApi.archiveArticle(aid, csrf),
                              )
                            }
                            className="rounded px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Archive
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={actionPending === article.id || isDeleting}
                          onClick={() =>
                            requestDelete({
                              id: article.id,
                              title: article.title,
                              type: "article",
                            })
                          }
                          className="rounded px-2 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Delete
                        </button>
                        {actionPending === article.id && (
                          <span className="px-2 py-1 text-xs text-stone-400">
                            …
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              className="mt-6 flex items-center justify-between"
              aria-label="Article pagination"
            >
              <p className="text-sm text-stone-500">
                {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}{" "}
                article{total !== 1 ? "s" : ""}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handlePageChange(Math.max(0, offset - PAGE_SIZE))
                  }
                  disabled={currentPage === 1}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => handlePageChange(offset + PAGE_SIZE)}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}
      <CreateArticleModal open={showCreateModal} onClose={() => setShowCreateModal(false)} />

      <DeleteConfirmationDialog
        open={deleteTarget !== null}
        onDismiss={cancelDelete}
        onConfirm={() => void confirmDelete()}
        itemName={deleteTarget?.title ?? ""}
        itemType="post"
        confirmLoading={isDeleting}
      />
    </main>
  );
}
