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

interface ResetPasswordFormProps {
  initialToken: string;
}

export function ResetPasswordForm({ initialToken }: ResetPasswordFormProps) {
  const [token] = useState(initialToken);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 12) {
      setError("Choose a password with at least 12 characters.");
      return;
    }

    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adminApi.resetPassword(token, password);
      setMessage(result.message);
      setPassword("");
      setConfirmation("");
    } catch (requestError) {
      if (
        requestError instanceof AdminApiError &&
        requestError.code === "INVALID_RESET_TOKEN"
      ) {
        setError("This reset link is invalid or has expired.");
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "The password could not be reset.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!token && !message) {
    return (
      <AuthShell
        title="Reset link required"
        description="Open the one-time password reset link generated for your account."
      >
        <Link
          href="/admin/forgot-password"
          className="inline-flex text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          Request a new reset link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      description="Use at least 12 characters. Completing the reset signs out every active administrator session."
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
            Sign in with the new password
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
            <label className={labelClassName} htmlFor="new-password">
              New password
            </label>
            <input
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              className={fieldClassName}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
            />
            <p className="mt-2 text-xs text-stone-500">
              Minimum 12 characters.
            </p>
          </div>

          <div>
            <label className={labelClassName} htmlFor="confirm-password">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              className={fieldClassName}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            className={primaryButtonClassName}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Resetting password…" : "Reset password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
