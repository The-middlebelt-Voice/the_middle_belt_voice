import { PageIntroHero } from "@/components/page-intro-hero";
import { createPageMetadata } from "@/lib/metadata";
import { SubscribeForm } from "./_client";
import { PageHeroImage } from "@/components/page-hero-image";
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
      <PageHeroImage index={0} />
      <PageIntroHero
        eyebrow="Subscribe"
        title="Stay informed on the topics you choose"
        description="Select the categories you want to follow and enter your email. You will receive a confirmation link before any newsletters are sent."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-xl">
          <SubscribeForm />
        </div>
      </section>
    </>
  );
}
