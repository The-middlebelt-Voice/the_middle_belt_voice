"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Notice } from "@/components/ui/notice";
import {
  ReaderApiError,
  fetchCategoriesForSubscription,
  subscribeToCategories,
  type PublicCategoryItem,
} from "@/lib/reader-api";

function errorMessage(error: unknown): string {
  if (error instanceof ReaderApiError) return error.message;
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export function SubscribeForm() {
  const [categories, setCategories] = useState<PublicCategoryItem[]>([]);
  const [email, setEmail] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [website, setWebsite] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetchCategoriesForSubscription()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (selectedIds.length === 0) {
      setFormError("Select at least one category.");
      return;
    }

    setIsSubmitting(true);

    try {
      await subscribeToCategories({
        email: email.trim(),
        categoryIds: selectedIds,
        website,
      });
      setSuccess(
        "Check your inbox — we've sent a verification link to confirm your subscription.",
      );
      setEmail("");
      setSelectedIds([]);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (success) {
    return (
      <Notice tone="info" title="Verification email sent">
        {success}
      </Notice>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Field
        label="Email address"
        htmlFor="subscribe-email"
        hint="Used only for category alerts. Unsubscribe at any time."
      >
        <Input
          id="subscribe-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={320}
          required
          disabled={isSubmitting}
        />
      </Field>

      <fieldset>
        <legend className="mb-3 block text-sm font-semibold text-midnight">
          Topics to follow
          <span className="ml-1 font-normal text-slate-muted">
            (select at least one)
          </span>
        </legend>

        {categories.length === 0 ? (
          <p className="text-sm text-slate-muted">
            Loading available categories…
          </p>
        ) : (
          <ul className="animate-fade-in grid gap-2 sm:grid-cols-2">
            {categories.map((cat) => (
              <li key={cat.id}>
                <label className="field-transition flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white px-4 py-3 text-sm hover:border-midnight/30 has-[:checked]:border-midnight has-[:checked]:bg-mist">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-stone-400 text-midnight focus:ring-midnight/30"
                    checked={selectedIds.includes(cat.id)}
                    onChange={() => toggleCategory(cat.id)}
                    disabled={isSubmitting}
                  />
                  <span>
                    <span className="font-semibold text-midnight">
                      {cat.name}
                    </span>
                    {cat.description ? (
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-muted">
                        {cat.description}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      {/* Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="subscribe-website">Leave this field empty</label>
        <input
          id="subscribe-website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {formError ? (
        <p className="animate-fade-in text-sm text-error" role="alert">
          {formError}
        </p>
      ) : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending link…" : "Send verification link"}
      </Button>

      <p className="text-xs leading-relaxed text-slate-muted">
        A confirmation email will be sent before your subscription is activated.
        Your address will not be shared. You can unsubscribe at any time using
        the link in any email we send.
      </p>
    </form>
  );
}
