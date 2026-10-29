"use client";

import { useRef, useState } from "react";
import { adminApi, readCsrfToken, type AdminMediaAsset } from "@/lib/admin-api";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_FILES = 20;

const ACCEPT_MAP = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/avif",
  document: "application/pdf",
  any: "image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf",
};

// ─── Types ────────────────────────────────────────────────────────────────────

/** Per-file state tracked during multi-file selection and upload. */
interface FileEntry {
  /** Browser-local ID to key React list items. */
  id: string;
  file: File;
  /** Thumbnail object URL for image files (revoked on removal). */
  previewUrl: string | null;
  status: "pending" | "uploading" | "success" | "error";
  error: string | null;
  asset: AdminMediaAsset | null;
}

interface MediaUploaderProps {
  /**
   * Current asset value (single-file mode, backward-compatible).
   * When `multiple` is false (default), the component behaves exactly as before.
   */
  value: AdminMediaAsset | null;
  onChange: (asset: AdminMediaAsset | null) => void;
  /**
   * Optional callback for multi-file results. Called after all files in a
   * batch have been processed. Provides the full array of successfully
   * uploaded assets.
   */
  onBatchChange?: (assets: AdminMediaAsset[]) => void;
  /** Allow selecting multiple files at once (up to MAX_FILES). */
  multiple?: boolean;
  visibility?: "public" | "private";
  accept?: "image" | "document" | "any";
  label?: string;
  disabled?: boolean;
  hint?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: string | number): string {
  const n = typeof bytes === "string" ? parseInt(bytes, 10) : bytes;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MiB`;
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function buildEntry(file: File): FileEntry {
  const isImage = file.type.startsWith("image/");
  return {
    id: makeId(),
    file,
    previewUrl: isImage ? URL.createObjectURL(file) : null,
    status: "pending",
    error: null,
    asset: null,
  };
}

// ─── Document icon (inline SVG to avoid an extra import) ─────────────────────

function DocIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className={className}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
    >
      <path
        fillRule="evenodd"
        d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

// ─── Single-asset preview row (used in single-file mode) ─────────────────────

function SingleAssetRow({
  value,
  disabled,
  isUploading,
  onRemove,
}: {
  value: AdminMediaAsset;
  disabled: boolean;
  isUploading: boolean;
  onRemove: () => void;
}) {
  const isImage = value.kind === "image";
  const previewUrl = value.publicUrl ?? null;

  return (
    <div className="mt-2 flex items-start gap-3 rounded-lg border border-line bg-mist/60 p-3">
      {isImage && previewUrl ? (
        <div className="size-14 shrink-0 overflow-hidden rounded-md border border-line bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex size-14 shrink-0 items-center justify-center rounded-md border border-line bg-white">
          <DocIcon className="size-6 text-slate-muted" />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-charcoal">
          {value.originalName}
        </p>
        <p className="mt-0.5 text-xs text-slate-muted">
          {value.mimeType} · {formatBytes(value.byteSize)}
        </p>
        {value.publicUrl && (
          <a
            href={value.publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 block truncate text-xs text-midnight underline decoration-line underline-offset-2 hover:decoration-midnight"
          >
            View file
          </a>
        )}
      </div>

      <button
        type="button"
        onClick={onRemove}
        disabled={disabled || isUploading}
        aria-label="Remove media"
        className="shrink-0 rounded p-1 text-slate-muted transition-colors duration-150 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <TrashIcon className="size-4" />
      </button>
    </div>
  );
}

// ─── File entry row (used in multi-file mode) ─────────────────────────────────

function FileEntryRow({
  entry,
  onRemove,
}: {
  entry: FileEntry;
  onRemove: (id: string) => void;
}) {
  const isImage = entry.file.type.startsWith("image/");

  return (
    <li className="flex items-center gap-3 rounded-lg border border-line bg-white p-2.5">
      {/* Thumbnail or doc icon */}
      <div className="size-10 shrink-0 overflow-hidden rounded-md border border-line bg-mist">
        {isImage && entry.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.previewUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <DocIcon className="size-5 text-slate-muted" />
          </div>
        )}
      </div>

      {/* Name + meta */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-charcoal">
          {entry.file.name}
        </p>
        <p className="mt-0.5 text-[0.65rem] text-slate-muted">
          {entry.file.type || "unknown"} · {formatBytes(entry.file.size)}
        </p>
        {entry.status === "error" && entry.error && (
          <p className="mt-0.5 text-[0.65rem] font-medium text-red-600">
            {entry.error}
          </p>
        )}
        {entry.status === "success" && (
          <p className="mt-0.5 text-[0.65rem] font-medium text-green-700">
            Uploaded
          </p>
        )}
      </div>

      {/* Status icon or remove button */}
      {entry.status === "uploading" ? (
        <svg
          aria-label="Uploading"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="size-4 shrink-0 animate-spin text-midnight"
        >
          <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
          <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
        </svg>
      ) : entry.status === "success" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="size-4 shrink-0 text-green-600"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-1.414 0l-4-4a1 1 0 1 1 1.414-1.414L8 12.586l7.293-7.293a1 1 0 0 1 1.414 0z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <button
          type="button"
          onClick={() => onRemove(entry.id)}
          aria-label={`Remove ${entry.file.name}`}
          className="shrink-0 rounded p-1 text-slate-muted transition-colors duration-150 hover:bg-red-50 hover:text-red-600"
        >
          <TrashIcon className="size-3.5" />
        </button>
      )}
    </li>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MediaUploader({
  value,
  onChange,
  onBatchChange,
  multiple = false,
  visibility = "public",
  accept = "image",
  label = "Media",
  disabled = false,
  hint,
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Single-file mode state ────────────────────────────────────────────────
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // ── Multi-file mode state ─────────────────────────────────────────────────
  const [fileEntries, setFileEntries] = useState<FileEntry[]>([]);
  const [limitWarning, setLimitWarning] = useState<string | null>(null);
  const [isBatchUploading, setIsBatchUploading] = useState(false);

  // ── Single-file handlers ──────────────────────────────────────────────────

  async function handleSingleFile(file: File) {
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please refresh and try again.");
      return;
    }

    setError(null);
    setIsUploading(true);

    try {
      const asset = await adminApi.uploadMedia(file, { visibility }, csrfToken);
      onChange(asset);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The upload failed. Please try again.",
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleSingleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleSingleFile(file);
  }

  function handleSingleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleSingleFile(file);
  }

  function handleSingleRemove() {
    onChange(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // ── Multi-file handlers ───────────────────────────────────────────────────

  function addFiles(incoming: File[]) {
    setLimitWarning(null);
    const current = fileEntries.length;
    const remaining = MAX_FILES - current;

    if (remaining <= 0) {
      setLimitWarning(`Maximum ${MAX_FILES} files per upload. Remove some files to add more.`);
      return;
    }

    let accepted = incoming;
    let truncated = false;

    if (incoming.length > remaining) {
      accepted = incoming.slice(0, remaining);
      truncated = true;
    }

    if (truncated) {
      setLimitWarning(
        `Only ${accepted.length} file${accepted.length === 1 ? "" : "s"} added. Maximum ${MAX_FILES} files per post.`,
      );
    }

    setFileEntries((prev) => [...prev, ...accepted.map(buildEntry)]);
    // Reset the input so the same files can be re-selected if needed.
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleMultiInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 0) addFiles(picked);
  }

  function handleMultiDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isBatchUploading) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) addFiles(dropped);
  }

  function removeFileEntry(id: string) {
    setFileEntries((prev) => {
      const entry = prev.find((f) => f.id === id);
      if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
    setLimitWarning(null);
  }

  async function handleBatchUpload() {
    const pending = fileEntries.filter((f) => f.status === "pending");
    if (pending.length === 0) return;

    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please refresh and try again.");
      return;
    }

    setError(null);
    setIsBatchUploading(true);

    // Mark all pending as uploading.
    setFileEntries((prev) =>
      prev.map((f) =>
        f.status === "pending" ? { ...f, status: "uploading" } : f,
      ),
    );

    // Upload each file individually so we can track per-file success/failure.
    const successfulAssets: AdminMediaAsset[] = [];

    await Promise.all(
      pending.map(async (entry) => {
        try {
          const asset = await adminApi.uploadMedia(
            entry.file,
            { visibility },
            csrfToken,
          );
          successfulAssets.push(asset);
          setFileEntries((prev) =>
            prev.map((f) =>
              f.id === entry.id
                ? { ...f, status: "success", asset }
                : f,
            ),
          );
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Upload failed.";
          setFileEntries((prev) =>
            prev.map((f) =>
              f.id === entry.id
                ? { ...f, status: "error", error: msg }
                : f,
            ),
          );
        }
      }),
    );

    setIsBatchUploading(false);

    // Notify parent of the full set of successful uploads from this batch.
    if (onBatchChange && successfulAssets.length > 0) {
      onBatchChange(successfulAssets);
    }

    // For backward compat: if there is exactly one success and no prior value,
    // also call onChange with the first asset.
    if (successfulAssets.length > 0 && !value) {
      onChange(successfulAssets[0]);
    }
  }

  const pendingCount = fileEntries.filter((f) => f.status === "pending").length;
  const anyUploading = isBatchUploading || isUploading;
  const atLimit = fileEntries.length >= MAX_FILES;

  // ── Render ────────────────────────────────────────────────────────────────

  if (!multiple) {
    // ── Single-file mode (original behavior) ───────────────────────────────
    return (
      <div>
        <p className="block text-sm font-medium text-charcoal">{label}</p>

        {value && (
          <SingleAssetRow
            value={value}
            disabled={disabled}
            isUploading={isUploading}
            onRemove={handleSingleRemove}
          />
        )}

        {!value && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !isUploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleSingleDrop}
            className={[
              "mt-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors duration-150",
              isDragging
                ? "border-midnight/40 bg-mist"
                : "border-line bg-white hover:border-midnight/25 hover:bg-mist/50",
              disabled || isUploading
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer",
            ].join(" ")}
            onClick={() => {
              if (!disabled && !isUploading) fileInputRef.current?.click();
            }}
            role="button"
            tabIndex={disabled || isUploading ? -1 : 0}
            aria-label="Click or drag to upload a file"
            onKeyDown={(e) => {
              if (
                (e.key === "Enter" || e.key === " ") &&
                !disabled &&
                !isUploading
              ) {
                fileInputRef.current?.click();
              }
            }}
          >
            {isUploading ? (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-8 animate-spin text-midnight"
                >
                  <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                  <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
                </svg>
                <p className="mt-3 text-sm font-medium text-midnight">
                  Uploading…
                </p>
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-8 text-slate-muted"
                >
                  <path d="M12 16V4m0 0L8 8m4-4 4 4" />
                  <path d="M20 16.7A5 5 0 0 1 15.3 22H8.7A5 5 0 0 1 4 16.7V16" />
                </svg>
                <p className="mt-3 text-sm font-medium text-midnight">
                  Click or drag a file to upload
                </p>
                <p className="mt-1 text-xs text-slate-muted">
                  {accept === "document"
                    ? "PDF only"
                    : accept === "image"
                      ? "JPEG, PNG, WebP, GIF, AVIF"
                      : "JPEG, PNG, WebP, GIF, AVIF or PDF"}
                  {" · Max 20 MiB"}
                </p>
              </>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_MAP[accept]}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled || isUploading}
          onChange={handleSingleInputChange}
        />

        {error && (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        {hint && !error && (
          <p className="mt-1.5 text-xs text-slate-muted">{hint}</p>
        )}
      </div>
    );
  }

  // ── Multi-file mode ─────────────────────────────────────────────────────────
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p className="block text-sm font-medium text-charcoal">{label}</p>
        {fileEntries.length > 0 && (
          <span className="text-xs text-slate-muted">
            {fileEntries.length} of {MAX_FILES} files selected
          </span>
        )}
      </div>

      {/* File list */}
      {fileEntries.length > 0 && (
        <ul className="mt-2 space-y-2" aria-label="Selected files">
          {fileEntries.map((entry) => (
            <FileEntryRow
              key={entry.id}
              entry={entry}
              onRemove={removeFileEntry}
            />
          ))}
        </ul>
      )}

      {/* Limit warning / general error */}
      {limitWarning && (
        <p className="mt-2 text-sm text-amber-700" role="alert">
          {limitWarning}
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {/* Drop zone — shown when not at limit */}
      {!atLimit && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !anyUploading) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleMultiDrop}
          className={[
            "mt-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-6 text-center transition-colors duration-150",
            isDragging
              ? "border-midnight/40 bg-mist"
              : "border-line bg-white hover:border-midnight/25 hover:bg-mist/50",
            disabled || anyUploading
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer",
          ].join(" ")}
          onClick={() => {
            if (!disabled && !anyUploading) fileInputRef.current?.click();
          }}
          role="button"
          tabIndex={disabled || anyUploading ? -1 : 0}
          aria-label={`Click or drag to add files (${MAX_FILES - fileEntries.length} remaining)`}
          onKeyDown={(e) => {
            if (
              (e.key === "Enter" || e.key === " ") &&
              !disabled &&
              !anyUploading
            ) {
              fileInputRef.current?.click();
            }
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-7 text-slate-muted"
          >
            <path d="M12 16V4m0 0L8 8m4-4 4 4" />
            <path d="M20 16.7A5 5 0 0 1 15.3 22H8.7A5 5 0 0 1 4 16.7V16" />
          </svg>
          <p className="mt-2 text-sm font-medium text-midnight">
            {fileEntries.length === 0
              ? "Click or drag files to upload"
              : `Add more files (${MAX_FILES - fileEntries.length} remaining)`}
          </p>
          <p className="mt-1 text-xs text-slate-muted">
            {accept === "document"
              ? "PDF only"
              : accept === "image"
                ? "JPEG, PNG, WebP, GIF, AVIF"
                : "JPEG, PNG, WebP, GIF, AVIF or PDF"}
            {` · Max ${MAX_FILES} files · Max 20 MiB each`}
          </p>
        </div>
      )}

      {atLimit && (
        <p className="mt-2 text-center text-xs text-amber-700">
          Maximum {MAX_FILES} files reached. Remove a file to add more.
        </p>
      )}

      {/* Upload button */}
      {pendingCount > 0 && (
        <button
          type="button"
          onClick={() => void handleBatchUpload()}
          disabled={disabled || anyUploading}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-midnight px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-midnight-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-midnight disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isBatchUploading ? (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-4 animate-spin"
              >
                <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
              </svg>
              Uploading…
            </>
          ) : (
            <>
              Upload {pendingCount} file{pendingCount === 1 ? "" : "s"}
            </>
          )}
        </button>
      )}

      {/* Hidden input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_MAP[accept]}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled || anyUploading}
        onChange={handleMultiInputChange}
      />

      {hint && !error && !limitWarning && (
        <p className="mt-1.5 text-xs text-slate-muted">{hint}</p>
      )}
    </div>
  );
}
