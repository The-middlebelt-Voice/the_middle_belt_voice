import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Corrections Policy",
  description:
    "How The Middle Belt Voice handles corrections, updates, and reader feedback.",
  path: "/corrections",
});

export default function CorrectionsPage() {
  return (
    <>
      <PageIntro
        eyebrow="Policy"
        title="Corrections Policy"
        description="Our commitment to accuracy, transparency, and timely correction of errors."
      />
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="prose max-w-none">
          <h2>Reporting an error</h2>
          <p>
            If you believe a published article contains a factual error, please
            use our <a href="/contact">contact form</a> or the{" "}
            <a href="/content-report">Content Report</a> pathway with the article
            title, URL, and specific details.
          </p>
          <h2>How we respond</h2>
          <ul>
            <li>We review credible correction requests promptly.</li>
            <li>Material factual corrections are noted clearly when made.</li>
            <li>Updates are made without erasing the context of correction where appropriate.</li>
          </ul>
          <h2>Editorial discretion</h2>
          <p>
            Corrections address factual errors. Editorial judgments, opinion,
            and analysis are not automatically corrected for disagreement alone.
          </p>
        </div>
      </section>
    </>
  );
}
