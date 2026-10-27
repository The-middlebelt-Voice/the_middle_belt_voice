import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Privacy Policy",
  description: "How The Middle Belt Voice collects, uses, and protects personal data.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Policy"
        title="Privacy Policy"
        description="This policy explains what data we collect and how we use it."
      />
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="prose max-w-none">
          <h2>Data we collect</h2>
          <ul>
            <li>Contact messages you send via our contact form.</li>
            <li>Email addresses you submit for category subscriptions (with verification).</li>
            <li>Comments and likes submitted without creating accounts (subject to moderation).</li>
          </ul>
          <h2>How we use data</h2>
          <p>
            We use data only for the purposes for which it was submitted (e.g.,
            responding to messages, sending subscription alerts you opted into,
            enabling reader interactions). We do not sell personal data.
          </p>
          <h2>Security</h2>
          <p>
            We apply reasonable technical and organizational measures to protect
            data. Access is limited to authorized personnel where necessary.
          </p>
          <h2>Cookies</h2>
          <p>
            Essential cookies/support mechanisms may be used for functionality
            and security. We avoid unnecessary tracking.
          </p>
        </div>
      </section>
    </>
  );
}
