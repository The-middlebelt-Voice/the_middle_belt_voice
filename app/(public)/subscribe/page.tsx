import { PageIntroHero } from "@/components/page-intro-hero";
import { createPageMetadata } from "@/lib/metadata";
// or, if it's a default export:
// import PageHeroImage from "@/components/page-hero-image";

export const metadata = createPageMetadata({
  title: "Subscribe",
  description:
    "Receive email updates from The Middle Belt Voice for the topics you care about.",
  path: "/subscribe",
});

export default function SubscribePage() {
  return (
    <>
      <PageIntroHero
        eyebrow="Subscribe"
        title="Stay in the loop"
        description="Choose the topics you care about and get a verification email before updates begin."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-xl">
          <SubscribeForm />
        </div>
      </section>
    </>
  );
}
