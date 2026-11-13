"use client";

import { useState } from "react";
import type { PublicMagazine } from "@/lib/api";

interface MagazineReaderProps {
  magazine: PublicMagazine;
}

/**
 * Renders the magazine reading experience.
 *
 * When a public file URL is available, shows an embedded PDF viewer using an
 * `<iframe>` with the browser's native PDF renderer. Provides a download
 * button when `downloadEnabled` is true. Falls back to a clear message when
 * no embedded viewer is available or the device cannot display PDFs.
 */
export function MagazineReader({ magazine }: MagazineReaderProps) {
  const [viewerError, setViewerError] = useState(false);

  const hasFile = Boolean(magazine.fileMedia);
  const isPdf = magazine.fileMedia?.mimeType === "application/pdf";
  const isImage = magazine.fileMedia?.mimeType.startsWith("image/") ?? false;

  // Phase 15: use the stored public URL when available.
  // For private files (downloadEnabled=false), a signed URL would be fetched
  // on demand — for now we surface the public URL which covers the common case.
  const fileUrl: string | null = magazine.fileMedia?.publicUrl ?? null;

  if (!hasFile) {
    return (
      <div className="animate-fade-in rounded-2xl border border-dashed border-midnight/20 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-midnight">
          This edition does not have a readable file attached.
        </p>
        <p className="mt-2 text-sm text-slate-muted">
          The editorial team will make the file available once it is uploaded.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Action bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-midnight">
            Read this edition
          </h2>
          <p className="mt-1 text-sm text-slate-muted">
            {isPdf
              ? "Open the reader below or download for offline reading."
              : isImage
                ? "View this edition below."
                : "Download the file to read this edition."}
          </p>
        </div>
        {magazine.downloadEnabled ? (
          <a
            href={fileUrl ?? "#"}
            download
            className="btn-transition inline-flex min-h-11 items-center gap-2 rounded-full bg-midnight px-5 py-2.5 text-sm font-semibold text-white hover:bg-midnight-deep focus-ring disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Download ${magazine.title}`}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 2v10" />
              <path d="M4 8l4 4 4-4" />
              <path d="M2 14h12" />
            </svg>
            Download
          </a>
        ) : null}
      </div>

      {/* Embedded viewer or fallback */}
      {isPdf && fileUrl && !viewerError ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <iframe
            src={fileUrl}
            title={`${magazine.title} — PDF reader`}
            className="h-[88vh] min-h-[600px] w-full"
            aria-label={`PDF reader for ${magazine.title}`}
            onError={() => setViewerError(true)}
          />
        </div>
      ) : isPdf && !fileUrl ? (
        /* File exists in storage but no accessible URL */
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-mist">
            <svg
              aria-hidden="true"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-slate-muted"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <p className="font-editorial text-lg font-semibold text-midnight">
            {magazine.title}
          </p>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-muted">
            This edition has a file attached but it is not yet publicly accessible.
            {magazine.downloadEnabled
              ? " You can download it using the button above."
              : ""}
          </p>
        </div>
      ) : isImage && fileUrl ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fileUrl}
            alt={`${magazine.title} edition`}
            className="mx-auto h-auto w-full object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : isImage && !fileUrl ? (
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <p className="font-editorial text-lg font-semibold text-midnight">
            {magazine.title}
          </p>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-muted">
            This edition has an image attached but it is not yet publicly accessible.
            {magazine.downloadEnabled
              ? " You can download it using the button above."
              : ""}
          </p>
        </div>
      ) : isPdf && viewerError ? (
        /* Viewer failed — show fallback */
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <p className="font-editorial text-lg font-semibold text-midnight">
            The embedded reader could not load.
          </p>
          <p className="mt-2 text-sm text-slate-muted">
            Your browser or device may not support inline PDF viewing.
            {magazine.downloadEnabled
              ? " Download the file to read this edition."
              : " Please try a different browser or device."}
          </p>
        </div>
      ) : (
        /* Non-PDF file */
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
          <p className="font-editorial text-lg font-semibold text-midnight">
            {magazine.title}
          </p>
          <p className="mt-2 text-sm text-slate-muted">
            This edition&apos;s file format ({magazine.fileMedia?.mimeType}) is
            not supported for inline viewing.
            {magazine.downloadEnabled
              ? " Download the file to read this edition."
              : ""}
          </p>
        </div>
      )}
    </div>
  );
}
