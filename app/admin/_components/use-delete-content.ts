"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiError, adminApi, readCsrfToken } from "@/lib/admin-api";
import { useToast } from "@/components/ui/toast";

export type DeletableContentType = "article" | "magazine";

export interface DeletableContentTarget {
  id: string;
  title: string;
  type: DeletableContentType;
}

interface UseDeleteContentOptions {
  /**
   * Called after a successful delete so the caller can remove the row from
   * its list without a full page reload.
   */
  onDeleted?: (target: DeletableContentTarget) => void;
}

/**
 * Shared delete workflow for admin content lists (articles and magazines).
 *
 * Handles the confirmation state, the in-flight request, the CSRF token and
 * the success/error toast. The caller only renders the confirmation dialog and
 * updates its own list state.
 */
export function useDeleteContent({ onDeleted }: UseDeleteContentOptions = {}) {
  const router = useRouter();
  const { show } = useToast();

  const [target, setTarget] = useState<DeletableContentTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Keep the latest callback without forcing the memoised handlers to change.
  const onDeletedRef = useRef(onDeleted);

  useEffect(() => {
    onDeletedRef.current = onDeleted;
  }, [onDeleted]);

  const requestDelete = useCallback((item: DeletableContentTarget) => {
    setTarget(item);
  }, []);

  const cancelDelete = useCallback(() => {
    if (isDeleting) return;
    setTarget(null);
  }, [isDeleting]);

  const confirmDelete = useCallback(async () => {
    if (!target || isDeleting) return;

    setIsDeleting(true);

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      show({
        type: "error",
        message: "Your session expired. Please sign in again.",
      });
      setIsDeleting(false);
      setTarget(null);
      return;
    }

    try {
      if (target.type === "magazine") {
        await adminApi.deleteMagazine(target.id, csrfToken);
      } else {
        await adminApi.deleteArticle(target.id, csrfToken);
      }

      show({
        type: "success",
        message: `“${target.title}” was deleted.`,
      });

      onDeletedRef.current?.(target);
      setTarget(null);
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }

      show({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "The item could not be deleted. Please try again.",
      });
    } finally {
      setIsDeleting(false);
    }
  }, [isDeleting, router, show, target]);

  return {
    /** Item currently awaiting confirmation, or null. */
    deleteTarget: target,
    /** True while the delete request is in flight. */
    isDeleting,
    /** Open the confirmation dialog for an item. */
    requestDelete,
    /** Close the confirmation dialog without deleting. */
    cancelDelete,
    /** Perform the delete for the item awaiting confirmation. */
    confirmDelete,
  };
}
