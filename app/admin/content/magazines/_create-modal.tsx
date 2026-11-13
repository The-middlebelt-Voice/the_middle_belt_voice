"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, readCsrfToken } from "@/lib/admin-api";
import { DocumentUploader } from "@/components/ui/document-uploader";
import { ImageUploader } from "@/components/ui/image-uploader";

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 320);
}

interface CreateMagazineModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateMagazineModal({ open, onClose }: CreateMagazineModalProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    slug: "",
    editionNumber: "",
    description: "",
    coverMediaId: null as string | null,
    fileMediaId: null as string | null,
  });
  const [slugAuto, setSlugAuto] = useState(true);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  if (!open) return null;

  function handleTitle(v: string) {
    setForm((p) => ({ ...p, title: v }));
    if (slugAuto) setForm((p) => ({ ...p, slug: slugify(v) }));
  }

  async function handleCreate() {
    setFormError("");
    setIsSaving(true);
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setFormError("Session expired. Please sign in again.");
      setIsSaving(false);
      return;
    }
    try {
      await adminApi.createMagazine(
        {
          title: form.title.trim(),
          slug: form.slug.trim() || undefined,
          editionNumber: form.editionNumber.trim() || null,
          description: form.description.trim() || null,
          coverMediaId: form.coverMediaId,
          fileMediaId: form.fileMediaId,
        },
        csrfToken,
      );
      onClose();
      router.push("/admin/content/magazines");
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Create failed.");
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-6 sm:py-10">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
              Administration
            </p>
            <h2 className="mt-1 text-lg font-semibold text-stone-900">
              Create magazine
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-stone-500 hover:bg-stone-100"
          >
            Close
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto px-6 py-6">
          {formError ? (
            <p
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {formError}
            </p>
          ) : null}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="magazine-title"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Title *
              </label>
              <input
                id="magazine-title"
                value={form.title}
                onChange={(e) => handleTitle(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="magazine-slug"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Slug
                </label>
                <input
                  id="magazine-slug"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugAuto(false);
                    setForm((p) => ({ ...p, slug: e.target.value }));
                  }}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="magazine-edition"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Edition number
                </label>
                <input
                  id="magazine-edition"
                  value={form.editionNumber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, editionNumber: e.target.value }))
                  }
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="magazine-description"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Description
              </label>
              <textarea
                id="magazine-description"
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-stone-200 p-4">
                <ImageUploader
                  label="Cover photo"
                  hint="Shown on the public magazine listing and on the edition page."
                  value={form.coverMediaId}
                  onChange={(asset) =>
                    setForm((p) => ({
                      ...p,
                      coverMediaId: asset?.id ?? null,
                    }))
                  }
                />
              </div>
              <div className="rounded-xl border border-stone-200 p-4">
                <DocumentUploader
                  label="Edition file (PDF)"
                  hint="The readable PDF shown in the inline magazine reader."
                  value={form.fileMediaId}
                  onChange={(asset) =>
                    setForm((p) => ({
                      ...p,
                      fileMediaId: asset?.id ?? null,
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-stone-200 px-6 py-4">
          <button
            type="button"
            disabled={isSaving || !form.title.trim()}
            onClick={handleCreate}
            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isSaving ? "Creating…" : "Create magazine"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-stone-500"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
