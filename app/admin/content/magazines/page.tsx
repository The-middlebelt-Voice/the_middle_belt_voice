"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminMagazine,
  type MagazineStatus,
} from "@/lib/admin-api";
import { MediaPicker } from "./_media-picker";

const STATUS_LABELS: Record<MagazineStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const STATUS_COLORS: Record<MagazineStatus, string> = {
  draft: "bg-stone-100 text-stone-600",
  published: "bg-emerald-50 text-emerald-800",
  archived: "bg-stone-100 text-stone-400",
};

const STATUS_FILTER_OPTIONS: Array<{
  label: string;
  value: MagazineStatus | "";
}> = [
  { label: "All", value: "" },
  { label: "Drafts", value: "draft" },
  { label: "Published", value: "published" },
  { label: "Archived", value: "archived" },
];

interface FetchParams {
  status: MagazineStatus | "";
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 320);
}

export default function MagazinesAdminPage() {
  const router = useRouter();

  const [magazines, setMagazines] = useState<AdminMagazine[]>([]);
  const [currentParams, setCurrentParams] = useState<FetchParams>({
    status: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [actionError, setActionError] = useState("");
  const [actionPending, setActionPending] = useState<string | null>(null);

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    editionNumber: "",
    description: "",
    fileMediaId: null as string | null,
  });
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listMagazines({
        status: currentParams.status || undefined,
        limit: 100,
      })
      .then(({ data }) => {
        if (cancelled) return;
        setMagazines(data);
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
            : "Magazines could not be loaded.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [currentParams, router]);

  function handleStatusFilterChange(value: MagazineStatus | "") {
    setIsLoading(true);
    setCurrentParams({ status: value });
  }

  async function handleAction(
    magazineId: string,
    action: (id: string, csrf: string) => Promise<AdminMagazine>,
  ) {
    setActionError("");
    setActionPending(magazineId);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await action(magazineId, csrfToken);
      setMagazines((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m)),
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

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsSaving(true);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setFormError("Session expired. Please sign in again.");
      setIsSaving(false);
      return;
    }

    try {
      const created = await adminApi.createMagazine(
        {
          title: form.title.trim(),
          slug: form.slug.trim() || undefined,
          editionNumber: form.editionNumber.trim() || null,
          description: form.description.trim() || null,
          fileMediaId: form.fileMediaId,
        },
        csrfToken,
      );
      setMagazines((prev) => [created, ...prev]);
      setForm({ title: "", slug: "", editionNumber: "", description: "", fileMediaId: null });
      setShowCreateForm(false);
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Create failed.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Magazines
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {showCreateForm ? "Cancel" : "New magazine"}
          </button>
          <a
            href="/admin/content/articles"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Articles
          </a>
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
              handleStatusFilterChange(option.value as MagazineStatus | "")
            }
            className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              currentParams.status === option.value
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

      {/* Create form */}
      {showCreateForm ? (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
          noValidate
        >
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-stone-500">
            New magazine edition
          </h2>

          {formError ? (
            <p
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {formError}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="mag-title"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Title <span aria-hidden="true">*</span>
              </label>
              <input
                id="mag-title"
                type="text"
                required
                maxLength={300}
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    title: e.target.value,
                    slug:
                      prev.slug === slugify(prev.title)
                        ? slugify(e.target.value)
                        : prev.slug,
                  }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="e.g. October 2026 Edition"
              />
            </div>

            <div>
              <label
                htmlFor="mag-slug"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                URL slug
              </label>
              <input
                id="mag-slug"
                type="text"
                maxLength={320}
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="auto-generated from title"
              />
            </div>

            <div>
              <label
                htmlFor="mag-edition"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Edition number
              </label>
              <input
                id="mag-edition"
                type="text"
                maxLength={40}
                value={form.editionNumber}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    editionNumber: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="e.g. Issue 5"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="mag-description"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Description
            </label>
            <textarea
              id="mag-description"
              rows={3}
              maxLength={10000}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
              placeholder="Optional edition description"
            />
          </div>

          <div className="mt-4">
            <MediaPicker
              label="Magazine file / cover media"
              value={form.fileMediaId}
              onChange={(val) => setForm((prev) => ({ ...prev, fileMediaId: val }))}
            />
          </div>

          <div className="mt-6 flex gap-2">
            <button
              type="submit"
              disabled={isSaving || !form.title.trim()}
              className="flex-1 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {isSaving ? "Creating…" : "Create magazine"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Magazine list */}
      {isLoading ? (
        <p className="text-sm text-stone-500" role="status">
          Loading magazines…
        </p>
      ) : magazines.length === 0 ? (
        <p className="text-sm text-stone-500">
          {currentParams.status
            ? `No ${STATUS_LABELS[currentParams.status as MagazineStatus].toLowerCase()} magazines.`
            : "No magazines yet. Create the first one."}
        </p>
      ) : (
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
                  Edition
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
                  File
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
              {magazines.map((magazine) => (
                <tr key={magazine.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="max-w-[220px]">
                      <p className="truncate font-medium text-stone-900">
                        {magazine.title}
                      </p>
                      <p className="truncate text-xs text-stone-400">
                        /{magazine.slug}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {magazine.editionNumber ?? (
                      <span className="italic text-stone-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[magazine.status]}`}
                    >
                      {STATUS_LABELS[magazine.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">
                    {magazine.fileMedia ? (
                      <span className="text-emerald-700">✓ Attached</span>
                    ) : (
                      <span className="text-stone-400">No file</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-stone-500">
                    {magazine.publishedAt
                      ? new Date(magazine.publishedAt).toLocaleDateString()
                      : new Date(magazine.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(magazine.status === "draft" ||
                        magazine.status === "published") && (
                        <button
                          type="button"
                          disabled={actionPending === magazine.id}
                          onClick={() =>
                            handleAction(magazine.id, (id, csrf) =>
                              adminApi.publishMagazine(id, csrf),
                            )
                          }
                          className="rounded px-2 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Publish
                        </button>
                      )}
                      {magazine.status !== "archived" && (
                        <button
                          type="button"
                          disabled={actionPending === magazine.id}
                          onClick={() =>
                            handleAction(magazine.id, (id, csrf) =>
                              adminApi.archiveMagazine(id, csrf),
                            )
                          }
                          className="rounded px-2 py-1 text-xs font-medium text-stone-500 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Archive
                        </button>
                      )}
                      {magazine.status === "archived" && (
                        <button
                          type="button"
                          disabled={actionPending === magazine.id}
                          onClick={() =>
                            handleAction(magazine.id, (id, csrf) =>
                              adminApi.restoreMagazine(id, csrf),
                            )
                          }
                          className="rounded px-2 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Restore
                        </button>
                      )}
                      {actionPending === magazine.id && (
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
      )}
    </main>
  );
}
