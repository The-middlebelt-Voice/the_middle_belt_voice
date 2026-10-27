"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onDismiss: () => void;
  title: string;
  children: ReactNode;
  closeLabel?: string;
  id?: string;
};

export function Dialog({
  open,
  onDismiss,
  title,
  children,
  closeLabel = "Close dialog",
  id,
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

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      onClose={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(88vw,22rem)] max-w-none border-0 bg-white p-0 text-charcoal shadow-2xl backdrop:bg-midnight/60 backdrop:backdrop-blur-sm open:animate-slide-in-right motion-reduce:open:animate-none"
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-line bg-midnight px-5 py-4 text-white">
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
            className="inline-flex size-10 items-center justify-center rounded text-white/70 transition-colors duration-150 hover:bg-white/10 hover:text-white active:bg-white/15"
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
