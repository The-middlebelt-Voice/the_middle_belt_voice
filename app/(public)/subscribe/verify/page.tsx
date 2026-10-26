import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";
import { VerifyClient } from "./_client";

export const metadata = createPageMetadata({
  title: "Verify subscription",
  description: "Confirm your email address to activate your subscription.",
  path: "/subscribe/verify",
});

export default function VerifyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Subscribe"
        title="Email verification"
        description="Confirming your subscription to The Middle Belt Voice."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-xl">
          <VerifyClient />
        </div>
      </section>
    </>
  );
}
