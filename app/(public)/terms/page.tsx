import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Terms of Use",
  description: "Terms governing use of The Middle Belt Voice website.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <>
      <PageIntro
        eyebrow="Policy"
        title="Terms of Use"
        description="By using this site, you agree to these terms."
      />
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="prose max-w-none">
          <h2>Use of content</h2>
          <p>
            Content published on this site is provided for informational
            purposes. Reuse may be subject to applicable rights; contact us for
            permissions.
          </p>
          <h2>Acceptable use</h2>
          <p>
            You agree not to misuse the site, submit harmful content, or
            attempt to bypass security measures.
          </p>
          <h2>Comments and messages</h2>
          <p>
            Reader comments and messages must be respectful and lawful. We
            reserve the right to moderate content in line with our policies.
          </p>
          <h2>Changes</h2>
          <p>
            These terms may be updated from time to time. Continued use of the
            site constitutes acceptance of updated terms.
          </p>
        </div>
      </section>
    </>
  );
}
