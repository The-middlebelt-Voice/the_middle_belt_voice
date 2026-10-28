import { PageIntroHero } from "@/components/page-intro-hero";
import { ContactMessaging } from "./_messaging";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { getPublicContactEmail } from "@/lib/contact";
import { createPageMetadata } from "@/lib/metadata";
import { PageHeroImage } from "@/components/page-hero-image";
// or, if it's a default export:
// import PageHeroImage from "@/components/page-hero-image";

export const metadata = createPageMetadata({
  title: "Contact",
  description:
    "Find the approved public contact channel for The Middle Belt Voice.",
  path: "/contact",
});

export default function ContactPage() {
  const contactEmail = getPublicContactEmail();

  return (
    <>
      <PageHeroImage index={3} />
      <PageIntroHero
        eyebrow="Contact"
        title="Get in touch with the publication"
        description="This page lists only contact channels that have been approved for public use. No placeholder addresses, phone numbers, or social profiles are displayed."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="font-editorial text-3xl font-semibold text-midnight">
            Public contact
          </h2>

          {contactEmail ? (
            <Card className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                Approved contact address
              </p>
              <p className="mt-4 break-words font-editorial text-2xl font-semibold text-midnight">
                {contactEmail}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                This address has been configured as the publication&apos;s
                public contact channel. Use it for general enquiries. Specific
                editorial procedures will be documented in the relevant
                policies once approved.
              </p>
              <a
                href={`mailto:${contactEmail}`}
                className={buttonClassName({ className: "mt-6" })}
              >
                Email the publication
              </a>
            </Card>
          ) : (
            <Notice className="mt-5" tone="warning" title="Contact channel not yet published">
              A verified public contact address has not been configured for
              this site. The publication does not display invented email
              addresses, phone numbers, office locations, or social accounts.
            </Notice>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <ContactMessaging />
        </div>
      </section>
    </>
  );
}
