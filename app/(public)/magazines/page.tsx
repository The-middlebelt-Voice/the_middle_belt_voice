import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  fetchPublicMagazines,
  formatPublishedDate,
  type PublicMagazine,
} from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Magazines",
  description:
    "Digital magazine editions from The Middle Belt Voice, with a focused reading experience.",
  path: "/magazines",
});

export default async function MagazinesPage() {
  const magazines = await fetchPublicMagazines().catch(() => []);

  return (
    <>
      <header className="bg-midnight text-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-soft">
            Magazines
          </p>
          <h1 className="mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
            Digital editions built for long-form reading.
          </h1>
          <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-white/70">
            Published magazine editions from The Middle Belt Voice, with a
            reading experience designed for phones, tablets, and desktops.
          </p>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {magazines.length === 0 ? (
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <EmptyState
              eyebrow="Editions"
              title="No magazine editions have been published yet."
              description="Published editions will appear here with their actual issue details. Draft covers, private files, and unpublished editions will not be listed."
              action={
                <ButtonLink href="/about" variant="secondary">
                  About the publication
                </ButtonLink>
              }
            />

            <aside className="rounded-2xl border border-line bg-white p-7 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                Reading experience
              </p>
              <h2 className="mt-3 font-editorial text-2xl font-semibold text-midnight">
                Designed for the page and the screen.
              </h2>
              <ul className="mt-5 space-y-4 text-sm leading-relaxed text-slate-muted">
                <li className="border-l-2 border-gold pl-4">
                  Editions are presented with clear issue identity and reading
                  context.
                </li>
                <li className="border-l-2 border-line pl-4">
                  Access to a published edition will follow its approved
                  access policy.
                </li>
                <li className="border-l-2 border-line pl-4">
                  Draft and unpublished editions remain private to authorized
                  staff.
                </li>
              </ul>
            </aside>
          </div>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {magazines.map((magazine) => (
              <li key={magazine.id}>
                <MagazineCard magazine={magazine} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function MagazineCard({ magazine }: { magazine: PublicMagazine }) {
  const publishedDate = magazine.publishedAt
    ? formatPublishedDate(magazine.publishedAt)
    : null;

  return (
    <Link
      href={`/magazines/${magazine.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-md"
    >
      {/* Cover area */}
      <div className="aspect-[3/4] overflow-hidden bg-midnight">
        {magazine.coverMedia && magazine.coverMedia.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/api/placeholder"
            alt={`Cover of ${magazine.title}`}
            width={magazine.coverMedia.width ?? 600}
            height={magazine.coverMedia.height ?? 800}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <span className="font-editorial text-2xl font-semibold text-white/60">
              {magazine.title}
            </span>
          </div>
        )}
      </div>

      {/* Meta */}
      <div className="flex flex-1 flex-col p-5">
        {magazine.editionNumber ? (
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
            {magazine.editionNumber}
          </p>
        ) : null}
        <h2 className="mt-2 font-editorial text-xl font-semibold leading-tight text-midnight group-hover:text-midnight-soft">
          {magazine.title}
        </h2>
        {magazine.description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-muted">
            {magazine.description}
          </p>
        ) : null}
        {publishedDate ? (
          <time
            dateTime={magazine.publishedAt ?? undefined}
            className="mt-auto pt-4 text-xs text-slate-muted"
          >
            {publishedDate}
          </time>
        ) : null}
      </div>
    </Link>
  );
}
