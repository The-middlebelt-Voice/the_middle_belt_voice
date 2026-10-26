import { PageIntro } from "@/components/page-intro";
import { ButtonLink, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { getPublicContactEmail } from "@/lib/contact";
import { createPageMetadata } from "@/lib/metadata";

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
      <PageIntro
        eyebrow="Contact"
        title="Get in touch with the publication"
        description="This page lists only contact channels that have been approved for public use. No placeholder addresses, phone numbers, or social profiles are displayed."
      />

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <div>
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

            <div className="mt-10">
              <h2 className="font-editorial text-3xl font-semibold text-midnight">
                Reader messaging
              </h2>
              <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-slate-muted">
                Secure guest messaging is not active yet. When it becomes
                available, readers will be able to exchange messages through a
                supported channel without creating a reader account. Messages
                cannot be sent or received through this page at present.
              </p>
            </div>
          </div>

          <aside className="rounded-2xl border border-line bg-white p-7 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
              Before you write
            </p>
            <h2 className="mt-3 font-editorial text-2xl font-semibold text-midnight">
              Help us direct your message.
            </h2>
            <ul className="mt-5 space-y-4 text-sm leading-relaxed text-slate-muted">
              <li className="border-l-2 border-gold pl-4">
                Describe the subject clearly and include enough context for the
                message to be understood.
              </li>
              <li className="border-l-2 border-line pl-4">
                Do not send passwords, private keys, financial details, or
                sensitive personal information.
              </li>
              <li className="border-l-2 border-line pl-4">
                Editorial policy, corrections, privacy, and terms details will
                be published only after their content is approved.
              </li>
            </ul>
            <ButtonLink
              href="/about"
              variant="secondary"
              className="mt-7 w-full"
            >
              Read about the publication
            </ButtonLink>
          </aside>
        </div>
      </section>
    </>
  );
}
