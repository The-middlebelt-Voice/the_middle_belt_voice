import Image from "next/image";
import { Card } from "@/components/ui/card";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "About",
  description:
    "Meet Pius Nden Dalen, Publisher of The Middle Belt Voice, and learn about the publication's leadership, mission, and commitment to credible journalism in Nigeria's Middle Belt.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      {/* Page introduction */}
      <section className="relative overflow-hidden border-b border-white/10 min-h-[64vh] sm:min-h-[70vh]">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/pexels-gwejeofafrica-38223531.jpg"
            alt=""
            fill
            priority
            className="object-cover object-center"
            sizes="(min-width: 1024px) 100vw, 100vw"
            loading="eager"
            decoding="async"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-midnight/90 via-midnight/70 to-midnight/40"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              About
            </p>
            <h1 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-tight text-white sm:text-4xl">
              About Middle Belt Voice
            </h1>
            <p className="mt-5 text-pretty text-base leading-relaxed text-white/80 sm:text-lg">
              Our leadership, our purpose and the voice behind the publication.
            </p>
          </div>
          <hr className="mt-10 border-t border-white/20" />
        </div>
      </section>

      {/* Publisher profile */}
      <section className="border-y border-line bg-white py-12 sm:py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-14 lg:items-start">
            {/* Portrait: left on desktop, above the biography on mobile. */}
            <div>
              <figure
                className="m-0 relative w-full max-w-[400px] aspect-[3/4] border border-line bg-white overflow-hidden"
              >
                <img
                  src="/images/prof.png"
                  alt="Pius Nden Dalen, Publisher of The Middle Belt Voice"
                  width={400}
                  height={533}
                  className="block w-full h-full object-cover object-center"
                  loading="eager"
                  decoding="async"
                />
              </figure>
            </div>

            {/* Biography: right on desktop, below the portrait on mobile. */}
            <div>
              <h2 className="font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
                PIUS NDEN DALEN
              </h2>
              <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-gold-ink">
                Publisher, Middle Belt Voice
              </p>
              <div className="mt-6 space-y-6 text-pretty text-base leading-relaxed text-slate-muted sm:text-lg">
                <p>
                  Pius Nden Dalen is an accomplished professional with academic
                  qualifications in Combined Honours (English and Linguistics),
                  a Postgraduate Diploma in Journalism, Public Relations and
                  Advertising, and an International Certificate in Human
                  Resource Management. His international exposure spans Israel,
                  Turkey, Brazil, Togo and Ethiopia.
                </p>
                <p>
                  A committed comrade and evangelist, he is a member of the 24
                  Elders Council and a retired Director of Social Services. He
                  is also the Chief Executive Officer of PN DALCOM and
                  Publisher of Middle Belt Voice.
                </p>
                <p>
                  Married and blessed with three children, Dalen combines
                  professional experience, public service and advocacy with a
                  deep commitment to the Middle Belt cause.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle separator between the publisher profile and the publication mission. */}
      <div className="border-t border-line mx-auto max-w-6xl" />

      {/* About Middle Belt Voice */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h2 className="font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
          ABOUT MIDDLE BELT VOICE
        </h2>
        <div className="mt-6 space-y-6 text-pretty text-base leading-relaxed text-slate-muted sm:text-lg">
          <p>
            Middle Belt Voice is dedicated to the ideals, sacrifices and
            enduring legacy of the founding fathers and champions of the Middle
            Belt liberation struggle. Its mission is to amplify the region&apos;s
            authentic story, promote truth without distortion and challenge the
            entrenched politics of division and subjugation that have
            undermined its richly endowed mineral and agricultural resources.
          </p>
          <p>
            With a resolute commitment to credible journalism, regional
            consciousness and constructive advocacy, the publication aspires to
            become a formidable national and international voice, projecting
            the aspirations, identity, interests and collective destiny of the
            Middle Belt people.
          </p>
        </div>
      </section>

      {/* Editorial approach */}
      <section className="border-y border-line bg-white py-12 sm:py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
              Editorial approach
            </p>
            <h2 className="mt-3 text-balance font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl">
              Principles that guide publication decisions.
            </h2>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <h3 className="font-editorial text-2xl font-semibold leading-tight text-midnight">
                Verification before publication
              </h3>
              <p className="mt-3 text-base leading-relaxed text-slate-muted sm:text-lg">
                We aim to confirm information before it is published and to
                separate confirmed facts from uncertainty, speculation, and
                opinion.
              </p>
            </Card>

            <Card>
              <h3 className="font-editorial text-2xl font-semibold leading-tight text-midnight">
                Clear editorial labeling
              </h3>
              <p className="mt-3 text-base leading-relaxed text-slate-muted sm:text-lg">
                Reporting, analysis, commentary, and opinion are presented as
                distinct forms so readers can understand what they are reading.
              </p>
            </Card>

            <Card>
              <h3 className="font-editorial text-2xl font-semibold leading-tight text-midnight">
                Accountability and correction
              </h3>
              <p className="mt-3 text-base leading-relaxed text-slate-muted sm:text-lg">
                When an error is identified, the publication will follow a
                documented corrections process. The public corrections policy
                will be linked here once approved.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
