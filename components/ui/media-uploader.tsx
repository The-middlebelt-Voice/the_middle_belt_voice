"use client";

import { useRef, useState } from "react";
import { adminApi, readCsrfToken, type AdminMediaAsset } from "@/lib/admin-api";

interface MediaUploaderProps {
  value: AdminMediaAsset | null;
  onChange: (asset: AdminMediaAsset | null) => void;
  visibility?: "public" | "private";
  accept?: "image" | "document" | "any";
  label?: string;
  disabled?: boolean;
  hint?: string;
}

const ACCEPT_MAP = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/avif",
  document: "application/pdf",
  any: "image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf",
};

function formatBytes(bytes: string | number): string {
  const n = typeof bytes === "string" ? parseInt(bytes, 10) : bytes;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MiB`;
}

export function MediaUploader({
  value,
  onChange,
  visibility = "public",
  accept = "image",
  label = "Media",
  disabled = false,
  hint,
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  async function handleFile(file: File) {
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

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function handleRemove() {
    onChange(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const isImage = value?.kind === "image";
  const previewUrl = value?.publicUrl ?? null;

  return (
    <div>
      <p className="block text-sm font-medium text-charcoal">{label}</p>

      {/* Current asset */}
      {value && (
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
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                className="size-6 text-slate-muted"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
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
            onClick={handleRemove}
            disabled={disabled || isUploading}
            aria-label="Remove media"
            className="shrink-0 rounded p-1 text-slate-muted transition-colors duration-150 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="size-4"
            >
              <path
                fillRule="evenodd"
                d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Drop zone */}
      {!value && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !isUploading) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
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

      {/* Hidden input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_MAP[accept]}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled || isUploading}
        onChange={handleInputChange}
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
