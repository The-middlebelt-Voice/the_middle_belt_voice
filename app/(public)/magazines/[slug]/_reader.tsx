"use client";

import { useState } from "react";
import type { PublicMagazine } from "@/lib/api";

interface MagazineReaderProps {
  magazine: PublicMagazine;
}

/**
 * Renders the magazine reading experience.
 *
 * When a public file is available, shows an embedded PDF viewer using an
 * `<iframe>` with the browser's native PDF renderer. Provides a download
 * button when `downloadEnabled` is true. Falls back to a clear message when
 * no embedded viewer is available or the device cannot display PDFs.
 *
 * Note: actual file URLs require media storage integration (Phase 15).
 * Until then, `fileMedia` is present in the API response but does not
 * include a `src` URL — this component handles that gracefully.
 */
export function MagazineReader({ magazine }: MagazineReaderProps) {
  const [viewerError, setViewerError] = useState(false);

  const hasFile = Boolean(magazine.fileMedia);
  const isPdf = magazine.fileMedia?.mimeType === "application/pdf";

  // Until media storage is configured (Phase 15), fileMedia does not
  // include a publicly accessible URL. We render a placeholder reader
  // experience that shows the reader controls and a clear fallback.
  const fileUrl: string | null = null;

  if (!hasFile) {
    return (
      <div className="rounded-2xl border border-dashed border-midnight/20 bg-white p-8 text-center">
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
    <div>
      {/* Action bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-midnight">
            Read this edition
          </h2>
          <p className="mt-1 text-sm text-slate-muted">
            {isPdf
              ? "Open the reader below or download for offline reading."
              : "Download the file to read this edition."}
          </p>
        </div>
        {magazine.downloadEnabled ? (
          <a
            href={fileUrl ?? "#"}
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-midnight px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-midnight-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50"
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
            className="h-[75vh] w-full"
            aria-label={`PDF reader for ${magazine.title}`}
            onError={() => setViewerError(true)}
          />
        </div>
      ) : isPdf && !fileUrl ? (
        /* File exists but no public URL yet — Phase 15 storage pending */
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
            This edition has a PDF file attached. The embedded reader will be
            available once media storage is configured.
            {magazine.downloadEnabled
              ? " You can download the file using the button above."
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
