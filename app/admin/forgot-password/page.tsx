"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AdminApiError, adminApi } from "@/lib/admin-api";
import {
  AuthShell,
  errorClassName,
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
} from "../_components/auth-shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const result = await adminApi.forgotPassword(email);
      setMessage(result.message);
    } catch (requestError) {
      setError(
        requestError instanceof AdminApiError
          ? requestError.message
          : "Password recovery could not be started.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your staff email address. Email delivery is not configured yet; a trusted operator must generate the one-time recovery link from the API host."
    >
      {message ? (
        <div className="space-y-5">
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
            role="status"
          >
            {message}
          </p>
          <Link
            href="/admin/login"
            className="inline-flex text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
          >
            Return to sign in
          </Link>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          {error ? (
            <p className={errorClassName} role="alert">
              {error}
            </p>
          ) : null}

          <div>
            <label className={labelClassName} htmlFor="recovery-email">
              Email address
            </label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={fieldClassName}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            className={primaryButtonClassName}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting…" : "Request password reset"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
