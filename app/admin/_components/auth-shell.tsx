import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6 py-16">
      <Link
        href="/"
        className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
      >
        The Middle Belt Voice
      </Link>
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
          Administration
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-900">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">{description}</p>
        <div className="mt-8">{children}</div>
      </div>
      <p className="mt-6 text-center text-sm text-stone-500">
        <Link
          href="/"
          className="rounded-sm underline decoration-stone-300 underline-offset-4 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          Return to the public site
        </Link>
      </p>
    </main>
  );
}

export const fieldClassName =
  "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 shadow-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 disabled:cursor-not-allowed disabled:bg-stone-100";

export const labelClassName = "block text-sm font-medium text-stone-800";

export const primaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-400";

export const errorClassName =
  "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800";
