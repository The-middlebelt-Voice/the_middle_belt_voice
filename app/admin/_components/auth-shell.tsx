import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-mist px-4 py-16 sm:px-6">
      <div className="w-full max-w-md">
        {/* Brand link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-midnight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <span
            className="grid size-8 place-items-center border border-gold/60 bg-midnight text-[0.5rem] font-bold tracking-[0.14em] text-white"
            aria-hidden="true"
          >
            MBV
          </span>
          <span className="font-editorial text-base font-semibold text-midnight">
            The Middle Belt Voice
          </span>
        </Link>

        {/* Card */}
        <div className="mt-8 rounded-2xl border border-line bg-white p-7 shadow-card sm:p-10">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-gold-ink">
            Administration
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold text-midnight">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-muted">
            {description}
          </p>
          <div className="mt-8">{children}</div>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-slate-muted">
          <Link
            href="/"
            className="text-midnight underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-midnight-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            Return to the public site
          </Link>
        </p>
      </div>
    </main>
  );
}

export const fieldClassName =
  "mt-2 w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-base text-charcoal shadow-sm outline-none transition-all duration-150 placeholder:text-slate-muted focus:border-midnight focus:ring-2 focus:ring-midnight/10 disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate-muted";

export const labelClassName =
  "block text-sm font-medium text-charcoal";

export const primaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-full bg-midnight px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-midnight-soft active:bg-midnight-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50";

export const errorClassName =
  "rounded-lg border border-error/20 bg-error-soft px-4 py-3 text-sm text-error";

export const successClassName =
  "rounded-lg border border-success/20 bg-success-soft px-4 py-3 text-sm text-success";
