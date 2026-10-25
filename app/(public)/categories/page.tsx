import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Categories",
  description:
    "Explore coverage from The Middle Belt Voice by topic and category.",
  path: "/categories",
});

export default function CategoriesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Categories"
        title="Coverage organized by topic"
        description="Category pages will help readers move from broad areas of coverage to the stories, analysis, and magazine content that interest them."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <EmptyState
          eyebrow="Topics"
          title="No public categories are available yet."
          description="Published categories will appear here once the editorial team creates them. Each category will link only to content that is publicly available."
          action={<ButtonLink href="/">Return home</ButtonLink>}
        />

        <Notice className="mt-8" title="How categories will work">
          Categories are assigned by the editorial team. A category page will
          not expose drafts, scheduled articles, private administrative notes,
          or unpublished magazine editions.
        </Notice>
      </section>
    </>
  );
}
