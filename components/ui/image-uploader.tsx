"use client";

import { useCallback, useRef, useState } from "react";
import {
  adminApi,
  readCsrfToken,
  type AdminMediaAsset,
} from "@/lib/admin-api";

/** Image MIME types accepted for cover photos and similar editorial images. */
const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const ACCEPT_ATTRIBUTE = ACCEPTED_IMAGE_TYPES.join(",");

/** Default maximum size for a single cover image (5 MiB). */
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;

const MAX_BYTES_LABEL = "5 MiB";

interface ImageUploaderProps {
  /** Media asset id currently attached. Null when nothing is attached. */
  value: string | null;
  /** Public URL of the currently attached image, used for the preview. */
  currentUrl?: string | null;
  /** Original filename of the currently attached image. */
  currentName?: string | null;
  /**
   * Called with the freshly uploaded asset, or null when the image is
   * removed. The parent decides what to do with the asset id.
   */
  onChange: (asset: AdminMediaAsset | null) => void;
  /** Visible label for the field. */
  label: string;
  /** Supporting copy shown under the control. */
  hint?: string;
  /** Shape of the preview thumbnail. */
  previewShape?: "square" | "portrait";
  disabled?: boolean;
}

/**
 * Single-image uploader with client-side validation and a live preview.
 *
 * Mobile behaviour:
 * - The control is a large tap target (min 44px tall) that opens the native
 *   file picker, which on phones offers the camera or the gallery.
 * - The file input is not `capture`-restricted, so users can pick either.
 * - Type and size are validated before any upload starts, with a clear
 *   message describing exactly what went wrong.
 */
export function ImageUploader({
  value,
  currentUrl,
  currentName,
  onChange,
  label,
  hint,
  previewShape = "portrait",
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [asset, setAsset] = useState<AdminMediaAsset | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The preview shows the freshly uploaded asset when there is one, otherwise
  // the cover that is currently saved on the record.
  const previewSrc = isRemoved
    ? null
    : (asset?.publicUrl ?? currentUrl ?? null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      const isAcceptedType = (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(
        file.type,
      );

      if (!isAcceptedType) {
        setError(
          "That file type is not supported. Choose a JPEG, PNG, or WebP image.",
        );
        return;
      }

      if (file.size > DEFAULT_MAX_BYTES) {
        setError(
          `That image is ${(file.size / 1_048_576).toFixed(1)} MiB. The maximum is ${MAX_BYTES_LABEL}.`,
        );
        return;
      }

      if (file.size === 0) {
        setError("That file is empty. Choose a different image.");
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
        setIsRemoved(false);
        onChange(uploaded);
      } catch (uploadError: unknown) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : "The image could not be uploaded. Please try again.",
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
    setIsRemoved(true);
    setError(null);
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const hasImage = Boolean(previewSrc);
  const isBusy = disabled || isUploading;

  return (
    <div>
      <p className="block text-sm font-medium text-charcoal">{label}</p>

      {hasImage ? (
        <div className="mt-2 flex flex-col gap-3 rounded-lg border border-line bg-mist/50 p-3 sm:flex-row sm:items-start">
          <div
            className={[
              "w-24 shrink-0 overflow-hidden rounded-md border border-line bg-white",
              previewShape === "portrait" ? "aspect-[3/4]" : "aspect-square",
            ].join(" ")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewSrc ?? ""}
              alt={`Preview of ${label.toLowerCase()}`}
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-charcoal">
              {asset?.originalName ?? currentName ?? "Image attached"}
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
                Replace image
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
          aria-label={`Choose an image for ${label.toLowerCase()}`}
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
                Choose a photo
              </p>
              <p className="mt-1 text-xs text-slate-muted">
                JPEG, PNG or WebP · up to {MAX_BYTES_LABEL}
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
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

      {value && !asset ? (
        <p className="mt-1.5 text-xs text-slate-muted">
          An image is currently attached. Upload a new one to replace it.
        </p>
      ) : null}
    </div>
  );
}
