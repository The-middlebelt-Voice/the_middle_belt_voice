import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";
import { ManageClient } from "./_client";

export const metadata = createPageMetadata({
  title: "Manage subscription",
  description: "Update the topics you follow on The Middle Belt Voice.",
  path: "/subscribe/manage",
});

export default function ManagePage() {
  return (
    <>
      <PageIntro
        eyebrow="Subscribe"
        title="Manage your subscription"
        description="Update the categories you follow or unsubscribe from all alerts."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-xl">
          <ManageClient />
        </div>
      </section>
    </>
  );
}
