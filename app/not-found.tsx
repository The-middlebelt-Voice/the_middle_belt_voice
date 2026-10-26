import type { Metadata } from "next";
import { PublicFrame } from "@/components/layout/public-frame";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <PublicFrame>
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
          404
        </p>
        <h1 className="mt-4 max-w-2xl text-balance font-editorial text-4xl font-semibold leading-tight text-midnight sm:text-5xl">
          Page not found.
        </h1>
        <p className="mt-5 max-w-xl text-pretty leading-relaxed text-slate-muted">
          The page you requested may have moved, or it may not be available yet.
          Use the links below to continue reading.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Return home</ButtonLink>
          <ButtonLink href="/news" variant="secondary">
            Visit news
          </ButtonLink>
        </div>
      </div>
    </PublicFrame>
  );
}
