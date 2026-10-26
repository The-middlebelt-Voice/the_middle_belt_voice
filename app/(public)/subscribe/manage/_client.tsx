"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  ReaderApiError,
  fetchCategoriesForSubscription,
  loadSubscriptionPreferences,
  updateSubscriptionPreferences,
  type PublicCategoryItem,
} from "@/lib/reader-api";

function errorMessage(error: unknown): string {
  if (error instanceof ReaderApiError) return error.message;
  return error instanceof Error ? error.message : "The request could not be completed.";
}

type LoadState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; message: string };

export function ManageClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [categories, setCategories] = useState<PublicCategoryItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!token) {
      void Promise.resolve().then(() =>
        setLoadState({
          status: "error",
          message: "No preferences token was provided. Use the link in your email.",
        }),
      );
      return;
    }

    let cancelled = false;

    Promise.all([
      loadSubscriptionPreferences(token),
      fetchCategoriesForSubscription().catch(() => [] as PublicCategoryItem[]),
    ])
      .then(([prefs, cats]) => {
        if (cancelled) return;
        setCategories(cats);
        setSelectedIds(prefs.categoryIds);
        setLoadState({ status: "ready" });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadState({ status: "error", message: errorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  function toggleCategory(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError("");
    setSuccess("");

    if (selectedIds.length === 0) {
      setFormError("Select at least one category.");
      return;
    }

    setIsSubmitting(true);

    try {
      await updateSubscriptionPreferences(token, selectedIds);
      setSuccess("Your subscription preferences have been updated.");
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loadState.status === "loading") {
    return (
      <div
        className="h-48 animate-pulse rounded-xl bg-mist motion-reduce:animate-none"
        role="status"
      >
        <span className="sr-only">Loading your subscription…</span>
      </div>
    );
  }

  if (loadState.status === "error") {
    return (
      <div className="space-y-6">
        <Notice tone="warning" title="Preferences unavailable">
          {loadState.message}
        </Notice>
        <ButtonLink href="/subscribe">Subscribe again</ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {success ? (
        <Notice tone="info" title="Preferences saved">
          {success}
        </Notice>
      ) : null}

      <fieldset>
        <legend className="mb-3 block text-sm font-semibold text-midnight">
          Topics you follow
        </legend>

        {categories.length === 0 ? (
          <p className="text-sm text-slate-muted">
            No categories are available at this time.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {categories.map((cat) => (
              <li key={cat.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white px-4 py-3 text-sm transition hover:border-midnight/30 has-[:checked]:border-midnight has-[:checked]:bg-mist">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-stone-400 text-midnight focus:ring-midnight/30"
                    checked={selectedIds.includes(cat.id)}
                    onChange={() => toggleCategory(cat.id)}
                    disabled={isSubmitting}
                  />
                  <span className="font-semibold text-midnight">{cat.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      {formError ? (
        <p className="text-sm text-breaking" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save preferences"}
        </Button>
        <a
          href={`/subscribe/unsubscribe?token=${encodeURIComponent(token)}`}
          className="text-sm font-semibold text-slate-muted underline underline-offset-2 hover:text-midnight"
        >
          Unsubscribe from all alerts
        </a>
      </div>
    </form>
  );
}
