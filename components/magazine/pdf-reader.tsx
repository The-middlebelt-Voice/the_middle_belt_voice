"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  PDFDocumentProxy,
  PDFPageProxy,
  RenderTask,
} from "pdfjs-dist";

/**
 * Inline PDF reader built on pdf.js.
 *
 * A plain `<iframe>` is not used because many mobile browsers refuse to
 * render PDFs in a frame and simply download the file instead. Rendering the
 * document with pdf.js gives a consistent reader on phones, tablets and
 * desktops, with page navigation and zoom.
 */

type PdfJsModule = typeof import("pdfjs-dist");

type PdfJsPromise = Promise<PdfJsModule>;

let pdfJsPromise: PdfJsPromise | null = null;

type PromiseWithResolvers = <T>() => {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
};

/**
 * Older mobile Safari releases do not ship `Promise.withResolvers`, which
 * pdf.js relies on. The polyfill keeps the reader working on those devices.
 */
function ensurePromiseWithResolvers(): void {
  const target = Promise as unknown as {
    withResolvers?: PromiseWithResolvers;
  };

  if (typeof target.withResolvers === "function") {
    return;
  }

  target.withResolvers = <T,>() => {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: unknown) => void;

    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });

    return { promise, resolve, reject };
  };
}

function loadPdfJs(): PdfJsPromise {
  if (!pdfJsPromise) {
    ensurePromiseWithResolvers();

    pdfJsPromise = import("pdfjs-dist").then((module) => {
      module.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();

      return module;
    });
  }

  return pdfJsPromise;
}

/** Zoom steps, expressed as a multiple of the fit-to-width scale. */
const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/** Number of pages rendered before the reader starts extending on demand. */
const INITIAL_RENDERED_PAGES = 2;

/** Extra pages rendered each time the reader reaches the rendered edge. */
const PAGE_BATCH_SIZE = 3;

interface PdfReaderProps {
  /** URL of the PDF file. */
  src: string;
  /** Publication title, used for the accessible reader label. */
  title: string;
  /**
   * Whether a download link may be offered. Mirrors the edition's published
   * download policy.
   */
  allowDownload?: boolean;
}

interface LoadedDocument {
  /** Identifies the request this document belongs to. */
  key: string;
  pdf: PDFDocumentProxy;
  numPages: number;
  basePageWidth: number;
}

interface LoadFailure {
  key: string;
  message: string;
}

interface PdfPageCanvasProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
}

/**
 * Renders a single PDF page into a canvas.
 *
 * The canvas is sized for the device pixel ratio so the page stays sharp on
 * high-density phone screens.
 */
function PdfPageCanvas({ pdf, pageNumber, scale }: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    async function renderPage() {
      const page: PDFPageProxy = await pdf.getPage(pageNumber);

      if (cancelled) return;

      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;

      if (!canvas) return;

      const context = canvas.getContext("2d");

      if (!context) return;

      const outputScale = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      renderTask = page.render({
        canvasContext: context,
        viewport,
        transform:
          outputScale !== 1
            ? [outputScale, 0, 0, outputScale, 0, 0]
            : undefined,
      });

      try {
        await renderTask.promise;
      } catch {
        // A cancelled render is expected when the zoom level changes.
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber, scale]);

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto block h-auto max-w-full bg-white shadow-sm"
      aria-label={`Page ${pageNumber}`}
      role="img"
    />
  );
}

export function PdfReader({ src, title, allowDownload = false }: PdfReaderProps) {
  const [reloadToken, setReloadToken] = useState(0);
  const [document, setDocument] = useState<LoadedDocument | null>(null);
  const [failure, setFailure] = useState<LoadFailure | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [renderedPages, setRenderedPages] = useState(INITIAL_RENDERED_PAGES);
  const [zoomIndex, setZoomIndex] = useState(2);
  const [containerWidth, setContainerWidth] = useState(0);

  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const requestKey = `${src}#${reloadToken}`;

  // The status is derived from the request key so a new source immediately
  // shows the loading state without an extra render pass.
  const status: "loading" | "ready" | "error" =
    failure?.key === requestKey
      ? "error"
      : document?.key === requestKey
        ? "ready"
        : "loading";

  const pdf = document?.key === requestKey ? document.pdf : null;
  const numPages = document?.key === requestKey ? document.numPages : 0;
  const basePageWidth =
    document?.key === requestKey ? document.basePageWidth : 0;

  // ── Load the document ──────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;

    loadPdfJs()
      .then(async (pdfjs) => {
        const task = pdfjs.getDocument({ url: src });

        const pdfDocument = await task.promise;

        if (cancelled) {
          void pdfDocument.destroy();
          return;
        }

        loaded = pdfDocument;

        const firstPage = await pdfDocument.getPage(1);
        const viewport = firstPage.getViewport({ scale: 1 });

        if (cancelled) {
          void pdfDocument.destroy();
          return;
        }

        setDocument({
          key: requestKey,
          pdf: pdfDocument,
          numPages: pdfDocument.numPages,
          basePageWidth: viewport.width,
        });
        setFailure(null);
        setCurrentPage(1);
        setRenderedPages(INITIAL_RENDERED_PAGES);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        setFailure({
          key: requestKey,
          message:
            error instanceof Error
              ? error.message
              : "The magazine file could not be loaded.",
        });
      });

    return () => {
      cancelled = true;
      if (loaded) {
        void loaded.destroy();
      }
    };
  }, [requestKey, src]);

  // ── Track the available width so pages fit the screen ──────────────────────

  useEffect(() => {
    const element = scrollerRef.current;

    if (!element) return;

    const update = () => {
      setContainerWidth(element.clientWidth);
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, [status]);

  // ── Rendering ──────────────────────────────────────────────────────────────

  const fitScale = useMemo(() => {
    if (!containerWidth || !basePageWidth) return 1;
    return Math.min(containerWidth / basePageWidth, 2);
  }, [containerWidth, basePageWidth]);

  const zoom = ZOOM_STEPS[zoomIndex];
  const renderScale = fitScale * zoom;

  const handlePageInView = useCallback(
    (pageNumber: number) => {
      setCurrentPage(pageNumber);
      setRenderedPages((previous) =>
        pageNumber >= previous
          ? Math.min(previous + PAGE_BATCH_SIZE, numPages)
          : previous,
      );
    },
    [numPages],
  );

  const scrollToPage = useCallback((pageNumber: number) => {
    const container = scrollerRef.current;

    if (!container) return;

    const target = container.querySelector<HTMLElement>(
      `[data-page="${pageNumber}"]`,
    );

    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    setCurrentPage(pageNumber);
  }, []);

  const visiblePages = useMemo(() => {
    if (!pdf) return [];

    return Array.from(
      { length: Math.min(renderedPages, numPages) },
      (_value, index) => index + 1,
    );
  }, [pdf, numPages, renderedPages]);

  // ── Track the page the reader is looking at ────────────────────────────────

  useEffect(() => {
    const container = scrollerRef.current;

    if (!container || status !== "ready" || visiblePages.length === 0) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        const first = visible[0];

        if (!first) return;

        const pageNumber = Number(
          (first.target as HTMLElement).dataset.page ?? Number.NaN,
        );

        if (!Number.isNaN(pageNumber)) {
          handlePageInView(pageNumber);
        }
      },
      { root: container, threshold: 0.2 },
    );

    container
      .querySelectorAll<HTMLElement>("[data-page]")
      .forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [handlePageInView, status, visiblePages]);

  // ── States ─────────────────────────────────────────────────────────────────

  if (status === "error") {
    return (
      <div
        className="rounded-2xl border border-red-200 bg-red-50/60 p-8 text-center"
        role="alert"
      >
        <p className="font-editorial text-lg font-semibold text-midnight">
          The magazine could not be displayed.
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-muted">
          {failure?.message ||
            "The inline reader could not load this file. You can try again or download the edition instead."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            className="inline-flex min-h-11 items-center rounded-full bg-midnight px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-midnight-soft focus-ring"
          >
            Try again
          </button>
          {allowDownload ? (
            <a
              href={`${src}${src.includes("?") ? "&" : "?"}download=1`}
              download
              className="inline-flex min-h-11 items-center rounded-full border border-midnight/20 px-5 py-2.5 text-sm font-semibold text-midnight transition hover:bg-mist focus-ring"
            >
              Download the edition
            </a>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      {/* Reader toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-mist/60 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1 || status !== "ready"}
            aria-label="Previous page"
            className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-white text-midnight transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scrollToPage(Math.min(numPages, currentPage + 1))}
            disabled={currentPage >= numPages || status !== "ready"}
            aria-label="Next page"
            className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-white text-midnight transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          <p
            className="ml-1 text-xs font-medium text-slate-muted"
            role="status"
            aria-live="polite"
          >
            {status === "ready"
              ? `Page ${currentPage} of ${numPages}`
              : "Preparing the reader…"}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomIndex((index) => Math.max(0, index - 1))}
            disabled={zoomIndex === 0 || status !== "ready"}
            aria-label="Zoom out"
            className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-white text-midnight transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5"
            >
              <path d="M5 12h14" />
            </svg>
          </button>
          <span className="min-w-[3.5rem] text-center text-xs font-medium text-slate-muted">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoomIndex((index) => Math.min(ZOOM_STEPS.length - 1, index + 1))
            }
            disabled={zoomIndex === ZOOM_STEPS.length - 1 || status !== "ready"}
            aria-label="Zoom in"
            className="inline-flex size-11 items-center justify-center rounded-lg border border-line bg-white text-midnight transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>

      {/* Document */}
      {status === "loading" ? (
        <div
          className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-16"
          role="status"
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-2 border-line border-t-midnight motion-reduce:animate-none"
          />
          <p className="text-sm font-medium text-slate-muted">
            Loading {title}…
          </p>
          <div className="h-2 w-48 overflow-hidden rounded-full bg-mist">
            <div className="skeleton-shimmer h-full w-full" />
          </div>
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="max-h-[80vh] min-h-[60vh] overflow-y-auto overscroll-contain bg-stone-100 px-2 py-4 sm:px-6"
          tabIndex={0}
          role="region"
          aria-label={`${title} — inline reader`}
        >
          {pdf ? (
            <div className="flex flex-col items-center gap-4">
              {visiblePages.map((pageNumber) => (
                <div key={pageNumber} data-page={pageNumber} className="w-full">
                  <PdfPageCanvas
                    pdf={pdf}
                    pageNumber={pageNumber}
                    scale={renderScale}
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
