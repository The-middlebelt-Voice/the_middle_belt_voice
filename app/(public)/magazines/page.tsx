import { MagazineCard } from "@/components/magazine-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { fetchPublicMagazines } from "@/lib/api";
import { createPageMetadata } from "@/lib/metadata";
import { PageHeroImage } from "@/components/page-hero-image";

// export const dynamic = "force-dynamic";
// export const revalidate = 0;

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
      <PageHeroImage index={1} />
      {/* Dark header */}
      <header className="border-b border-white/10 bg-midnight text-white">
        <div className="animate-fade-up mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-0.5 w-8 bg-gold" aria-hidden="true" />
            <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-gold/80">
              Digital editions
            </p>
          </div>
          <h1 className="mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
            Digital editions built for long-form reading.
          </h1>
          <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-white/70">
            Published magazine editions from The Middle Belt Voice, with a
            reading experience designed for phones, tablets, and desktops.
          </p>
        </div>
      </header>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {magazines.length === 0 ? (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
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

            <aside className="rounded-xl border border-line bg-white p-7 shadow-card">
              <p className="text-[0.65rem] font-semibold uppercase tracking-widest text-gold-ink">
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
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
