import { PageIntroHero } from "@/components/page-intro-hero";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { createPageMetadata } from "@/lib/metadata";
import { coverageAreas, siteConfig } from "@/lib/site";
import { PageHeroImage } from "@/components/page-hero-image";


export const metadata = createPageMetadata({
  title: "About",
  description:
    "Learn about The Middle Belt Voice, its editorial focus, and its approach to responsible reporting.",
  path: "/about",
});

const editorialPrinciples = [
  {
    title: "Verification before publication",
    description:
      "We aim to confirm information before it is published and to separate confirmed facts from uncertainty, speculation, and opinion.",
  },
  {
    title: "Clear editorial labeling",
    description:
      "Reporting, analysis, commentary, and opinion are presented as distinct forms so readers can understand what they are reading.",
  },
  {
    title: "Accountability and correction",
    description:
      "When an error is identified, the publication will follow a documented corrections process. The public corrections policy will be linked here once approved.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHeroImage index={2} />
      <PageIntroHero
        eyebrow="About"
        title="A publication focused on the Middle Belt"
        description={`${siteConfig.name} is a digital news, public affairs, and magazine publication covering developments affecting Nigeria's Middle Belt.`}
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
              Our purpose
            </p>
            <h2 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
              Clear reporting for a complex region.
            </h2>
          </div>
          <div className="space-y-5 text-pretty text-base leading-relaxed text-slate-muted sm:text-lg">
            <p>
              The Middle Belt is home to diverse communities, institutions, and
              public debates. Coverage of the region deserves clarity, context,
              and a careful account of what is known and what remains uncertain.
            </p>
            <p>
              This publication brings together political news, public affairs
              reporting, analysis, commentary, and digital magazine journalism
              in one reading experience.
            </p>
            <p>
              Our aim is to help readers follow important developments without
              sensationalism, and to make the distinction between reporting,
              analysis, and opinion easy to see.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {coverageAreas.map((area) => (
            <Card key={area.title} className="bg-mist/50">
              <h2 className="font-editorial text-2xl font-semibold text-midnight">
                {area.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                {area.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
              Editorial approach
            </p>
            <h2 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
              Principles that guide publication decisions.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {editorialPrinciples.map((principle) => (
              <Card key={principle.title}>
                <h3 className="font-editorial text-2xl font-semibold text-midnight">
                  {principle.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                  {principle.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <Notice title="Publication status">
            The public site is in an early stage. Published stories, category
            pages, magazine editions, and reader features will appear as they
            are approved and released. No unverified publication details are
            displayed to fill empty sections.
          </Notice>
          <ButtonLink href="/contact">Contact the publication</ButtonLink>
        </div>
      </section>
    </>
  );
}
