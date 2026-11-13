"use client";

import { Dialog } from "./dialog";
import { Button } from "./button";

interface DeleteConfirmationDialogProps {
  open: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
  /** Name of the item being deleted, shown in the confirmation copy. */
  itemName: string;
  /** Noun used in the prompt, e.g. "post" or "magazine". */
  itemType?: string;
  /** True while the delete request is in flight. */
  confirmLoading?: boolean;
}

/**
 * Accessible confirmation dialog for destructive actions.
 *
 * Uses the shared `Dialog` component so focus management, scroll locking and
 * the modal entrance animation stay consistent with the rest of the admin
 * dashboard. The confirm button is disabled while the request is in flight to
 * prevent double submissions.
 */
export function DeleteConfirmationDialog({
  open,
  onDismiss,
  onConfirm,
  itemName,
  itemType = "post",
  confirmLoading = false,
}: DeleteConfirmationDialogProps) {
  return (
    <Dialog
      open={open}
      onDismiss={confirmLoading ? () => undefined : onDismiss}
      title={`Delete this ${itemType}?`}
      variant="centered"
    >
      <p className="text-sm leading-relaxed text-charcoal">
        Delete <strong className="font-semibold">{itemName}</strong>? This
        cannot be undone.
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-muted">
        The {itemType} and any files attached to it (cover photo, images and
        PDF files) are permanently removed.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="ghost"
          onClick={onDismiss}
          disabled={confirmLoading}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={onConfirm}
          loading={confirmLoading}
          disabled={confirmLoading}
          className="w-full sm:w-auto"
        >
          {confirmLoading ? "Deleting…" : `Delete ${itemType}`}
        </Button>
      </div>
    </Dialog>
  );
}
