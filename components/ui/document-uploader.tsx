"use client";

import { useCallback, useRef, useState } from "react";
import {
  adminApi,
  readCsrfToken,
  type AdminMediaAsset,
} from "@/lib/admin-api";

/** Maximum size for an uploaded PDF edition (20 MiB). */
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_BYTES_LABEL = "20 MiB";

interface DocumentUploaderProps {
  /** Media asset id currently attached. Null when nothing is attached. */
  value: string | null;
  /** Original filename of the currently attached document. */
  currentName?: string | null;
  /**
   * Called with the freshly uploaded asset, or null when the document is
   * removed.
   */
  onChange: (asset: AdminMediaAsset | null) => void;
  /** Visible label for the field. */
  label: string;
  /** Supporting copy shown under the control. */
  hint?: string;
  disabled?: boolean;
}

/**
 * Single-document uploader restricted to PDF files.
 *
 * Mirrors `ImageUploader`: a large tap target for phones, client-side
 * validation with a clear message, and an upload progress state.
 */
export function DocumentUploader({
  value,
  currentName,
  onChange,
  label,
  hint,
  disabled = false,
}: DocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [asset, setAsset] = useState<AdminMediaAsset | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      if (file.type !== "application/pdf") {
        setError("That file type is not supported. Choose a PDF document.");
        return;
      }

      if (file.size === 0) {
        setError("That file is empty. Choose a different document.");
        return;
      }

      if (file.size > MAX_BYTES) {
        setError(
          `That PDF is ${(file.size / 1_048_576).toFixed(1)} MiB. The maximum is ${MAX_BYTES_LABEL}.`,
        );
        return;
      }

      const csrfToken = readCsrfToken();

      if (!csrfToken) {
        setError("Your session expired. Please sign in again.");
        return;
      }

      setIsUploading(true);

      try {
        const uploaded = await adminApi.uploadMedia(
          file,
          { visibility: "public" },
          csrfToken,
        );

        setAsset(uploaded);
        onChange(uploaded);
      } catch (uploadError: unknown) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : "The document could not be uploaded. Please try again.",
        );
      } finally {
        setIsUploading(false);
        if (inputRef.current) {
          inputRef.current.value = "";
        }
      }
    },
    [onChange],
  );

  function handleRemove() {
    setAsset(null);
    setError(null);
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const hasDocument = Boolean(asset || value);
  const isBusy = disabled || isUploading;

  return (
    <div>
      <p className="block text-sm font-medium text-charcoal">{label}</p>

      {hasDocument ? (
        <div className="mt-2 flex flex-col gap-3 rounded-lg border border-line bg-mist/50 p-3 sm:flex-row sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md border border-line bg-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="size-6 text-slate-muted"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-charcoal">
              {asset?.originalName ?? currentName ?? "Document attached"}
            </p>
            {asset ? (
              <p className="mt-0.5 text-xs text-slate-muted">
                {asset.mimeType} ·{" "}
                {(Number(asset.byteSize) / 1_048_576).toFixed(1)} MiB
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isBusy}
                className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Replace PDF
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={isBusy}
                className="inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => {
            if (!isBusy) inputRef.current?.click();
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file && !isBusy) void handleFile(file);
          }}
          role="button"
          tabIndex={isBusy ? -1 : 0}
          aria-label={`Choose a PDF for ${label.toLowerCase()}`}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isBusy) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={[
            "mt-2 flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors duration-150",
            "border-line bg-white hover:border-midnight/25 hover:bg-mist/50",
            isBusy ? "cursor-not-allowed opacity-60" : "",
          ].join(" ")}
        >
          {isUploading ? (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-7 animate-spin text-midnight motion-reduce:animate-none"
              >
                <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
                <path d="M12 3a9 9 0 0 1 9 9" />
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
                className="size-7 text-slate-muted"
              >
                <path d="M12 16V4m0 0L8 8m4-4 4 4" />
                <path d="M20 16.7A5 5 0 0 1 15.3 22H8.7A5 5 0 0 1 4 16.7V16" />
              </svg>
              <p className="mt-3 text-sm font-medium text-midnight">
                Choose a PDF
              </p>
              <p className="mt-1 text-xs text-slate-muted">
                PDF only · up to {MAX_BYTES_LABEL}
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={isBusy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-muted">{hint}</p>
      ) : null}
    </div>
  );
}
