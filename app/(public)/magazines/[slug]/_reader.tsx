"use client";

import type { PublicMagazine } from "@/lib/api";
import { toBrowserMediaUrl } from "@/lib/api-url";
import { PdfReader } from "@/components/magazine/pdf-reader";

interface MagazineReaderProps {
  magazine: PublicMagazine;
}

/**
 * Renders the magazine reading experience.
 *
 * The edition PDF is displayed inline with a pdf.js powered reader, which
 * works on phones, tablets and desktops. Many mobile browsers refuse to
 * render a PDF inside an `<iframe>` and download it instead, so the document is
 * rendered by pdf.js rather than delegated to the browser.
 *
 * A secondary download link is offered when `downloadEnabled` is true.
 */
export function MagazineReader({ magazine }: MagazineReaderProps) {
  const hasFile = Boolean(magazine.fileMedia);
  const isPdf = magazine.fileMedia?.mimeType === "application/pdf";
  const isImage = magazine.fileMedia?.mimeType.startsWith("image/") ?? false;

  /**
   * The edition file is streamed through the API so the reader receives
   * same-origin bytes. Storage buckets are served from a separate CDN origin
   * that usually does not allow cross-origin reads, which would break the
   * inline reader on some deployments.
   */
  const pdfUrl = isPdf ? `/api/magazines/${magazine.slug}/file` : null;
  const imageUrl = isImage
    ? toBrowserMediaUrl(magazine.fileMedia?.publicUrl ?? null)
    : null;
  const downloadUrl = isPdf
    ? `/api/magazines/${magazine.slug}/file?download=1`
    : imageUrl;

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
              ? "Read the edition below — use the page controls and zoom to read at your own pace."
              : isImage
                ? "View this edition below."
                : "Download the file to read this edition."}
          </p>
        </div>
        {magazine.downloadEnabled && downloadUrl ? (
          <a
            href={downloadUrl}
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

      {/* Inline reader */}
      {isPdf && pdfUrl ? (
        <PdfReader
          src={pdfUrl}
          title={magazine.title}
          allowDownload={magazine.downloadEnabled}
        />
      ) : isImage && imageUrl ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`${magazine.title} edition`}
            className="mx-auto h-auto w-full object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : isImage ? (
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
