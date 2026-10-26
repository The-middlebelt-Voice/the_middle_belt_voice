import { Suspense } from "react";
import type { Metadata } from "next";
import { ArticleCardSkeleton } from "@/components/article-card";
import { MagazineCardSkeleton } from "@/components/magazine-card";
import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";
import { SearchExperience } from "./_search-experience";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Search",
    description:
      "Search published stories, reporting, analysis, and digital magazine editions from The Middle Belt Voice.",
    path: "/search",
  }),
  robots: {
    index: false,
    follow: true,
  },
};

function SearchFallback() {
  return (
    <section
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      aria-busy="true"
    >
      <p className="sr-only" role="status">
        Loading search results…
      </p>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7" aria-hidden="true">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-4 w-28 animate-pulse rounded bg-line" />
            <div className="mt-3 h-12 w-full animate-pulse rounded-lg bg-mist" />
          </div>
          <div className="lg:col-span-2">
            <div className="h-4 w-24 animate-pulse rounded bg-line" />
            <div className="mt-3 h-12 w-full animate-pulse rounded-lg bg-mist" />
          </div>
          <div className="lg:col-span-2">
            <div className="h-4 w-20 animate-pulse rounded bg-line" />
            <div className="mt-3 h-12 w-full animate-pulse rounded-lg bg-mist" />
          </div>
          <div className="lg:col-span-3">
            <div className="h-4 w-16 animate-pulse rounded bg-line" />
            <div className="mt-3 h-12 w-full animate-pulse rounded-lg bg-mist" />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t border-line pt-5">
          <div className="h-11 w-24 animate-pulse rounded-full bg-line" />
          <div className="h-11 w-28 animate-pulse rounded-full bg-line" />
        </div>
      </div>

      <div className="mt-10" aria-hidden="true">
        <div className="h-8 w-64 animate-pulse rounded bg-line" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <ArticleCardSkeleton />
          <ArticleCardSkeleton />
          <ArticleCardSkeleton />
          <MagazineCardSkeleton />
          <MagazineCardSkeleton />
          <MagazineCardSkeleton />
        </div>
      </div>
    </section>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <>
      <PageIntro
        eyebrow="Search"
        title="Find reporting, analysis, and digital editions."
        description="Search published stories and magazine editions, then narrow results by category, topic, story format, or publication order."
      />

      <Suspense fallback={<SearchFallback />}>
        <SearchExperience searchParams={searchParams} />
      </Suspense>
    </>
  );
}
