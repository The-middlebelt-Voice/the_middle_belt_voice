import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Article not found",
  robots: { index: false },
};

export default function ArticleNotFound() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="h-1 w-12 rounded-full bg-gold" aria-hidden="true" />
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-slate-muted">
        404
      </p>
      <h1 className="mt-2 text-balance font-editorial text-4xl font-semibold text-midnight sm:text-5xl">
        This article was not found.
      </h1>
      <p className="mt-4 max-w-xl leading-relaxed text-slate-muted">
        The article may have been removed, its URL may have changed, or the
        link you followed may be incorrect.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/news"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-midnight px-5 py-2.5 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-midnight/90"
        >
          Browse news
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-midnight/20 bg-white px-5 py-2.5 text-sm font-semibold tracking-wide text-midnight transition-colors hover:border-midnight/40 hover:bg-mist"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
