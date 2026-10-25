"use client";

import { Button, ButtonLink } from "@/components/ui/button";

type PublicErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function PublicError({ reset }: PublicErrorProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
        Something went wrong
      </p>
      <h1 className="mt-4 max-w-2xl text-balance font-editorial text-4xl font-semibold leading-tight text-midnight sm:text-5xl">
        This page could not be loaded.
      </h1>
      <p className="mt-5 max-w-xl text-pretty leading-relaxed text-slate-muted">
        Try loading the page again. If the problem continues, return to the
        homepage and use the available navigation.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" variant="secondary">
          Return home
        </ButtonLink>
      </div>
    </div>
  );
}
