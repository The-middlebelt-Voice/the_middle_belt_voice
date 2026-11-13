"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminMagazine,
  type MagazineStatus,
} from "@/lib/admin-api";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirm-dialog";
import { DocumentUploader } from "@/components/ui/document-uploader";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useDeleteContent } from "@/app/admin/_components/use-delete-content";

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

interface Props {
  id: string;
}

export default function EditMagazineClient({ id }: Props) {
  const router = useRouter();

  const [magazine, setMagazine] = useState<AdminMagazine | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [editionNumber, setEditionNumber] = useState("");
  const [description, setDescription] = useState("");
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [fileMediaId, setFileMediaId] = useState<string | null>(null);
  const [downloadEnabled, setDownloadEnabled] = useState(false);

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const initializedRef = useRef(false);

  const applyMagazine = useCallback((data: AdminMagazine) => {
    setMagazine(data);
    setTitle(data.title);
    setSlug(data.slug);
    setEditionNumber(data.editionNumber ?? "");
    setDescription(data.description ?? "");
    setCoverMediaId(data.coverMedia?.id ?? null);
    setFileMediaId(data.fileMedia?.id ?? null);
    setDownloadEnabled(data.downloadEnabled);
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    adminApi
      .getMagazine(id)
      .then((data) => {
        applyMagazine(data);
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
            : "Magazine could not be loaded.",
        );
        setIsLoading(false);
      });
  }, [id, applyMagazine, router]);

  const {
    deleteTarget,
    isDeleting,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useDeleteContent({
    onDeleted: () => {
      router.replace("/admin/content/magazines");
      router.refresh();
    },
  });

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

    try {
      const updated = await adminApi.updateMagazine(
        id,
        {
          title: title.trim(),
          slug: slug.trim() || undefined,
          editionNumber: editionNumber.trim() || null,
          description: description.trim() || null,
          coverMediaId,
          fileMediaId,
          downloadEnabled,
        },
        csrfToken,
      );
      applyMagazine(updated);
      setSuccessMsg("Changes saved.");
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setFormError(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStatusAction(
    action: (id: string, csrf: string) => Promise<AdminMagazine>,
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
      applyMagazine(updated);
      setSuccessMsg(
        label === "publish"
          ? "Magazine published."
          : label === "archive"
            ? "Magazine archived."
            : "Magazine restored.",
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

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <p className="text-sm text-stone-500" role="status">
          Loading magazine…
        </p>
      </main>
    );
  }

  if (loadError || !magazine) {
    return (
      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {loadError || "Magazine not found."}
        </p>
        <Link
          href="/admin/content/magazines"
          className="mt-4 inline-block text-sm font-medium text-emerald-800 underline underline-offset-4 hover:text-emerald-900"
        >
          ← Back to magazines
        </Link>
      </main>
    );
  }

  const canEdit = magazine.status !== "archived";

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Edit magazine
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[magazine.status]}`}
            >
              {STATUS_LABELS[magazine.status]}
            </span>
            {magazine.publishedAt ? (
              <span className="text-xs text-stone-400">
                Published {new Date(magazine.publishedAt).toLocaleDateString()}
              </span>
            ) : null}
          </div>
        </div>
        <Link
          href="/admin/content/magazines"
          className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          ← Magazines
        </Link>
      </div>

      {/* Status actions */}
      <section
        aria-labelledby="magazine-status-actions"
        className="mb-6 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <h2
          id="magazine-status-actions"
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
          {magazine.status !== "published" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.publishMagazine(i, csrf),
                  "publish",
                )
              }
              className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "publish" ? "Publishing…" : "Publish"}
            </button>
          )}

          {magazine.status !== "archived" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.archiveMagazine(i, csrf),
                  "archive",
                )
              }
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "archive" ? "Archiving…" : "Archive"}
            </button>
          )}

          {magazine.status === "archived" && (
            <button
              type="button"
              disabled={!!actionPending}
              onClick={() =>
                handleStatusAction(
                  (i, csrf) => adminApi.restoreMagazine(i, csrf),
                  "restore",
                )
              }
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionPending === "restore" ? "Restoring…" : "Restore"}
            </button>
          )}

          <button
            type="button"
            disabled={!!actionPending || isDeleting}
            onClick={() =>
              requestDelete({
                id: magazine.id,
                title: magazine.title,
                type: "magazine",
              })
            }
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Delete
          </button>
        </div>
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
            This magazine is archived and cannot be edited. Restore it first.
          </p>
        ) : null}

        <section
          aria-labelledby="magazine-details-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="magazine-details-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Edition details
          </h2>

          <div className="mb-4">
            <label
              htmlFor="edit-magazine-title"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Title
            </label>
            <input
              id="edit-magazine-title"
              type="text"
              maxLength={300}
              disabled={!canEdit}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-magazine-slug"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                URL slug
              </label>
              <input
                id="edit-magazine-slug"
                type="text"
                maxLength={320}
                disabled={!canEdit}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
              />
            </div>

            <div>
              <label
                htmlFor="edit-magazine-edition"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Edition number
              </label>
              <input
                id="edit-magazine-edition"
                type="text"
                maxLength={40}
                disabled={!canEdit}
                value={editionNumber}
                onChange={(e) => setEditionNumber(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="edit-magazine-description"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Description
            </label>
            <textarea
              id="edit-magazine-description"
              rows={5}
              maxLength={10000}
              disabled={!canEdit}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-y rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600 disabled:bg-stone-50 disabled:text-stone-400"
            />
          </div>
        </section>

        <section
          aria-labelledby="magazine-media-section"
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <h2
            id="magazine-media-section"
            className="mb-4 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Cover photo and edition file
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            <ImageUploader
              label="Cover photo"
              hint="Shown on the public magazine listing and at the top of the edition page."
              value={coverMediaId}
              currentUrl={magazine.coverMedia?.publicUrl ?? null}
              currentName={magazine.coverMedia?.originalName ?? null}
              onChange={(asset) => setCoverMediaId(asset?.id ?? null)}
              disabled={!canEdit}
            />

            <DocumentUploader
              label="Edition file (PDF)"
              hint="The readable PDF displayed in the inline magazine reader."
              value={fileMediaId}
              currentName={magazine.fileMedia?.originalName ?? null}
              onChange={(asset) => setFileMediaId(asset?.id ?? null)}
              disabled={!canEdit}
            />
          </div>

          <div className="mt-6 flex items-start gap-3">
            <input
              id="edit-magazine-download"
              type="checkbox"
              disabled={!canEdit}
              checked={downloadEnabled}
              onChange={(e) => setDownloadEnabled(e.target.checked)}
              className="mt-0.5 size-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-600 disabled:opacity-50"
            />
            <label
              htmlFor="edit-magazine-download"
              className="text-sm text-stone-700"
            >
              Offer a download link alongside the inline reader
            </label>
          </div>
        </section>

        {canEdit && (
          <div className="flex flex-wrap gap-3 pb-6">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {isSaving ? "Saving…" : "Save changes"}
            </button>
            <Link
              href="/admin/content/magazines"
              className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Back
            </Link>
          </div>
        )}
      </form>

      <DeleteConfirmationDialog
        open={deleteTarget !== null}
        onDismiss={cancelDelete}
        onConfirm={() => void confirmDelete()}
        itemName={deleteTarget?.title ?? ""}
        itemType="magazine"
        confirmLoading={isDeleting}
      />
    </main>
  );
}
