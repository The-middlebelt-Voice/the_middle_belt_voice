import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  fetchPublicMagazineBySlug,
  formatPublishedDate,
  getMagazineCoverMedia,
} from "@/lib/api";
import { toBrowserMediaUrl } from "@/lib/api-url";
import { siteConfig, siteUrl } from "@/lib/site";
import { MagazineReader } from "./_reader";
import { ViewTracker } from "./_view-tracker";
import { ShareButton } from "../../news/[slug]/_share-button";

// export const dynamic = "force-dynamic";
// export const revalidate = 0;

interface MagazineDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: MagazineDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const magazine = await fetchPublicMagazineBySlug(slug).catch(() => null);

  if (!magazine) {
    return { title: "Magazine not found" };
  }

  const title = `${magazine.title} — ${siteConfig.name}`;
  const description =
    magazine.description ??
    `Read ${magazine.title} from ${siteConfig.name}.`;
  const canonical = `/magazines/${slug}`;
  const absoluteCanonical = `${siteUrl}/magazines/${slug}`;

  return {
    title: magazine.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "en_NG",
      siteName: siteConfig.name,
      title,
      description,
      url: absoluteCanonical,
      publishedTime: magazine.publishedAt ?? undefined,
    },
  };
}

export default async function MagazineDetailPage({
  params,
}: MagazineDetailPageProps) {
  const { slug } = await params;
  const magazine = await fetchPublicMagazineBySlug(slug).catch(() => null);

  if (!magazine) {
    notFound();
  }

  const coverMedia = getMagazineCoverMedia(magazine);
  const coverUrl = toBrowserMediaUrl(coverMedia?.publicUrl ?? null);
  const publishedDate = magazine.publishedAt
    ? formatPublishedDate(magazine.publishedAt)
    : null;

  return (
    <>
      {/* Header */}
      <header className="border-b border-line bg-white">
        <div className="animate-fade-up mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Magazine location" className="mb-6">
            <Link
              href="/magazines"
              className="nav-link-transition rounded-sm text-sm font-semibold text-slate-muted hover:text-midnight focus-ring"
            >
              &larr; All magazines
            </Link>
          </nav>

          <div
            className={[
              "grid gap-8 sm:items-start",
              coverUrl ? "sm:grid-cols-[200px_1fr]" : "sm:grid-cols-1",
            ].join(" ")}
          >
            {/* Cover thumbnail — omitted entirely when the edition has no
                cover photo, so the title block takes the full width. */}
            {coverUrl ? (
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-midnight">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverUrl}
                  alt={`Cover of ${magazine.title}`}
                  width={coverMedia?.width ?? 600}
                  height={coverMedia?.height ?? 800}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            {/* Title block */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                {magazine.editionNumber ?? "Digital edition"}
              </p>
              <h1 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-[1.1] text-midnight sm:text-4xl lg:text-5xl">
                {magazine.title}
              </h1>
              {magazine.description ? (
                <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-slate-muted">
                  {magazine.description}
                </p>
              ) : null}
              {publishedDate ? (
                <time
                  dateTime={magazine.publishedAt ?? undefined}
                  className="mt-4 block text-sm text-slate-muted"
                >
                  Published {publishedDate}
                </time>
              ) : null}
              <div className="mt-5">
                <ShareButton
                  title={magazine.title}
                  url={siteUrl ? `${siteUrl}/magazines/${slug}` : undefined}
                  contentType="magazine"
                  magazineId={magazine.id}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Reader / file area */}
      <section className="mx-auto w-full max-w-[1800px] px-3 py-8 sm:px-4 sm:py-10 lg:px-6">
        <MagazineReader magazine={magazine} />
      </section>
      <ViewTracker magazineId={magazine.id} />
    </>
  );
}
