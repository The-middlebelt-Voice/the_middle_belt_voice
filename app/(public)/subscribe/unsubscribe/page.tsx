import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";
import { UnsubscribeClient } from "./_client";

export const metadata = createPageMetadata({
  title: "Unsubscribe",
  description: "Stop receiving email alerts from The Middle Belt Voice.",
  path: "/subscribe/unsubscribe",
});

export default function UnsubscribePage() {
  return (
    <>
      <PageIntro
        eyebrow="Subscribe"
        title="Unsubscribe"
        description="Remove your address from all category alerts."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-xl">
          <UnsubscribeClient />
        </div>
      </section>
    </>
  );
}
