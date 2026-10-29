"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AdminApiError, adminApi } from "@/lib/admin-api";
import {
  AuthShell,
  errorClassName,
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
} from "../_components/auth-shell";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await adminApi.login(email, password);
      router.replace("/admin");
      router.refresh();
    } catch (requestError) {
      if (
        requestError instanceof AdminApiError &&
        requestError.code === "INVALID_CREDENTIALS"
      ) {
        setError("The email address or password is incorrect.");
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Sign in could not be completed.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      description="Use your staff account to manage editorial operations. Reader accounts are not required on the public site."
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {error ? (
          <p className={errorClassName} role="alert">
            {error}
          </p>
        ) : null}

        <div>
          <label className={labelClassName} htmlFor="admin-email">
            Email address
          </label>
          <input
            id="admin-email"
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

        <div>
          <div className="flex items-center justify-between gap-4">
            <label className={labelClassName} htmlFor="admin-password">
              Password
            </label>
            <Link
              href="/admin/forgot-password"
              className="text-sm font-medium text-midnight underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-midnight-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className={fieldClassName}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors duration-150 hover:text-midnight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className={primaryButtonClassName}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}
