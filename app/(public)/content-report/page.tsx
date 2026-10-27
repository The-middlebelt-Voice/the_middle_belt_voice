import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/button";

export const metadata = createPageMetadata({
  title: "Content Report",
  description: "Report content concerns to The Middle Belt Voice editorial team.",
  path: "/content-report",
});

export default function ContentReportPage() {
  return (
    <>
      <PageIntro
        eyebrow="Report"
        title="Report a content concern"
        description="Use this pathway to raise concerns about published content for editorial review."
      />
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="prose max-w-none">
          <p>
            Please include the article title, URL, publication date (if known),
            and a clear description of your concern. For factual corrections,
            see our <a href="/corrections">Corrections Policy</a>.
          </p>
        </div>
        <div className="mt-8">
          <ButtonLink href="/contact">Go to contact form</ButtonLink>
        </div>
      </section>
    </>
  );
}
