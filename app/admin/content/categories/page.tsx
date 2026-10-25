"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminCategory,
} from "@/lib/admin-api";

type FormMode = "create" | "edit";

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  sortOrder: string;
}

const emptyForm: CategoryFormState = {
  name: "",
  slug: "",
  description: "",
  sortOrder: "",
};

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export default function CategoriesPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editTarget, setEditTarget] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(emptyForm);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [actionError, setActionError] = useState("");
  const [actionPending, setActionPending] = useState<string | null>(null);

  function handleAuthError(error: unknown): boolean {
    if (error instanceof AdminApiError && error.status === 401) {
      router.replace("/admin/login");
      return true;
    }
    return false;
  }

  useEffect(() => {
    let active = true;

    adminApi
      .listCategories()
      .then((data) => {
        if (active) {
          setCategories(data);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (handleAuthError(error)) return;
        setPageError(
          error instanceof Error
            ? error.message
            : "Categories could not be loaded.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setFormMode("create");
    setEditTarget(null);
    setForm(emptyForm);
    setFormError("");
  }

  function openEdit(category: AdminCategory) {
    setFormMode("edit");
    setEditTarget(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      sortOrder: String(category.sortOrder),
    });
    setFormError("");
  }

  function handleNameChange(value: string) {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug:
        formMode === "create" || prev.slug === slugify(prev.name)
          ? slugify(value)
          : prev.slug,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsSaving(true);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setFormError("Session expired. Please sign in again.");
      setIsSaving(false);
      return;
    }

    const sortOrderValue = form.sortOrder.trim();
    const sortOrder =
      sortOrderValue !== "" ? parseInt(sortOrderValue, 10) : undefined;

    try {
      if (formMode === "create") {
        const created = await adminApi.createCategory(
          {
            name: form.name,
            slug: form.slug || undefined,
            description: form.description.trim() || null,
            sortOrder,
          },
          csrfToken,
        );
        setCategories((prev) =>
          [...prev, created].sort((a, b) => {
            if (a.sortOrder !== b.sortOrder)
              return a.sortOrder - b.sortOrder;
            return a.name.localeCompare(b.name);
          }),
        );
        setForm(emptyForm);
      } else if (editTarget) {
        const updated = await adminApi.updateCategory(
          editTarget.id,
          {
            name: form.name,
            slug: form.slug || undefined,
            description: form.description.trim() || null,
            sortOrder,
          },
          csrfToken,
        );
        setCategories((prev) =>
          prev
            .map((c) => (c.id === updated.id ? updated : c))
            .sort((a, b) => {
              if (a.sortOrder !== b.sortOrder)
                return a.sortOrder - b.sortOrder;
              return a.name.localeCompare(b.name);
            }),
        );
        setEditTarget(updated);
        setForm({
          name: updated.name,
          slug: updated.slug,
          description: updated.description ?? "",
          sortOrder: String(updated.sortOrder),
        });
      }
    } catch (error: unknown) {
      if (handleAuthError(error)) return;
      setFormError(
        error instanceof Error ? error.message : "Save failed.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleArchive(category: AdminCategory) {
    setActionError("");
    setActionPending(category.id);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await adminApi.archiveCategory(category.id, csrfToken);
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)),
      );
      if (editTarget?.id === category.id) {
        setEditTarget(updated);
      }
    } catch (error: unknown) {
      if (handleAuthError(error)) return;
      setActionError(
        error instanceof Error ? error.message : "Archive failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  async function handleRestore(category: AdminCategory) {
    setActionError("");
    setActionPending(category.id);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      setActionPending(null);
      return;
    }

    try {
      const updated = await adminApi.restoreCategory(category.id, csrfToken);
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)),
      );
      if (editTarget?.id === category.id) {
        setEditTarget(updated);
      }
    } catch (error: unknown) {
      if (handleAuthError(error)) return;
      setActionError(
        error instanceof Error ? error.message : "Restore failed.",
      );
    } finally {
      setActionPending(null);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-12">
        <p className="text-sm text-stone-600" role="status">
          Loading categories…
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="mb-8 flex items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Categories
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/admin/content/articles"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Articles
          </a>
          <a
            href="/admin"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Dashboard
          </a>
        </div>
      </div>

      {pageError ? (
        <p
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {pageError}
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Category list */}
        <section aria-labelledby="categories-heading">
          <h2
            id="categories-heading"
            className="mb-4 text-sm font-semibold uppercase tracking-wide text-stone-500"
          >
            {categories.length} categor{categories.length === 1 ? "y" : "ies"}
          </h2>

          {actionError ? (
            <p
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {actionError}
            </p>
          ) : null}

          {categories.length === 0 ? (
            <p className="text-sm text-stone-500">
              No categories yet. Create the first one.
            </p>
          ) : (
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white shadow-sm">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-stone-900">
                        {category.name}
                      </span>
                      {!category.isActive ? (
                        <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                          Archived
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-stone-400">
                      /{category.slug} · order {category.sortOrder}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="rounded px-2 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      Edit
                    </button>
                    {category.isActive ? (
                      <button
                        type="button"
                        onClick={() => handleArchive(category)}
                        disabled={actionPending === category.id}
                        className="rounded px-2 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionPending === category.id
                          ? "Archiving…"
                          : "Archive"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRestore(category)}
                        disabled={actionPending === category.id}
                        className="rounded px-2 py-1 text-xs font-medium text-stone-600 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionPending === category.id
                          ? "Restoring…"
                          : "Restore"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Create / edit form */}
        <section aria-labelledby="category-form-heading">
          <h2
            id="category-form-heading"
            className="mb-4 text-sm font-semibold uppercase tracking-wide text-stone-500"
          >
            {formMode === "create" ? "New category" : "Edit category"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
            noValidate
          >
            {formError ? (
              <p
                className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {formError}
              </p>
            ) : null}

            <div className="mb-4">
              <label
                htmlFor="category-name"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="category-name"
                type="text"
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="e.g. Political News"
              />
            </div>

            <div className="mb-4">
              <label
                htmlFor="category-slug"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                URL slug
              </label>
              <input
                id="category-slug"
                type="text"
                maxLength={140}
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="auto-generated from name"
              />
            </div>

            <div className="mb-4">
              <label
                htmlFor="category-description"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Description
              </label>
              <textarea
                id="category-description"
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="Optional description"
              />
            </div>

            <div className="mb-6">
              <label
                htmlFor="category-sort-order"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Sort order
              </label>
              <input
                id="category-sort-order"
                type="number"
                min={0}
                max={10000}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    sortOrder: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 transition focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600"
                placeholder="Auto (appended last)"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isSaving || !form.name.trim()}
                className="flex-1 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-400"
              >
                {isSaving
                  ? "Saving…"
                  : formMode === "create"
                    ? "Create category"
                    : "Save changes"}
              </button>
              {formMode === "edit" ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
