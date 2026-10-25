import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "News",
  description:
    "Published news, reporting, and analysis from The Middle Belt Voice.",
  path: "/news",
});

const editorialFormats = [
  {
    title: "Reporting",
    description:
      "News accounts focused on verified information, clear sourcing, and useful context.",
  },
  {
    title: "Analysis",
    description:
      "Explanations of public affairs, policy, and regional developments beyond the immediate headline.",
  },
  {
    title: "Commentary",
    description:
      "Clearly labeled opinion and perspective pieces that add to public understanding.",
  },
] as const;

export default function NewsPage() {
  return (
    <>
      <PageIntro
        eyebrow="News"
        title="Reporting from across the Middle Belt"
        description="News, public affairs reporting, analysis, and commentary will be published here as they are ready for readers."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <EmptyState
          eyebrow="News archive"
          title="No stories have been published yet."
          description="This page will list published stories in reverse chronological order. It will not display drafts, private editorial notes, or unverified material."
          action={<ButtonLink href="/about">About the publication</ButtonLink>}
        />

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {editorialFormats.map((format) => (
            <Card key={format.title} className="bg-mist/50">
              <h2 className="font-editorial text-2xl font-semibold text-midnight">
                {format.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                {format.description}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
