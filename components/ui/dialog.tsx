"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onDismiss: () => void;
  title: string;
  children: ReactNode;
  closeLabel?: string;
  id?: string;
  /**
   * Layout variant.
   * - `drawer` (default): right-aligned panel used for editing panels.
   * - `centered`: centered modal used for confirmations and short prompts.
   */
  variant?: "drawer" | "centered";
};

/**
 * Modal dialog with animations per skill §16:
 * - Entrance: scale-in (opacity + scale + small Y translate) at 220 ms ease-enter
 * - Backdrop: fade-in at 200 ms
 * - No exit animation that blocks interaction (native <dialog> close is instant)
 */
export function Dialog({
  open,
  onDismiss,
  title,
  children,
  closeLabel = "Close dialog",
  id,
  variant = "drawer",
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Lock body scroll when open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const isCentered = variant === "centered";

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      onClose={onDismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
      className={[
        isCentered
          ? "fixed inset-0 m-auto h-fit max-h-[90dvh] w-[min(94vw,32rem)] max-w-none overflow-hidden rounded-2xl border-0 bg-white p-0 text-charcoal shadow-2xl"
          : "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(88vw,22rem)] max-w-none border-0 bg-white p-0 text-charcoal shadow-2xl",
        /* Backdrop: fade in 200 ms */
        "backdrop:bg-midnight/60 backdrop:backdrop-blur-sm backdrop:transition-opacity backdrop:duration-200",
        /* Panel entrance: scale-in 220 ms ease-enter (§16) */
        "open:animate-scale-in motion-reduce:open:animate-none",
      ].join(" ")}
    >
      <div
        className={
          isCentered
            ? "flex max-h-[90dvh] flex-col"
            : "flex h-full flex-col"
        }
      >
        {/* Header */}
        <div
          className={[
            "flex items-center justify-between gap-4 border-b border-line bg-midnight px-5 py-4 text-white",
            isCentered ? "rounded-t-2xl" : "",
          ].join(" ")}
        >
          <h2
            id={titleId}
            className="font-editorial text-xl font-semibold tracking-wide"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={closeLabel}
            className="inline-flex size-10 items-center justify-center rounded nav-link-transition text-white/70 hover:bg-white/10 hover:text-white active:bg-white/15 focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="size-5"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6">{children}</div>
      </div>
    </dialog>
  );
}
