import { PageIntro } from "@/components/page-intro";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Editorial Policy",
  description:
    "Editorial principles, accuracy standards, labeling, and accountability for The Middle Belt Voice.",
  path: "/editorial-policy",
});

const principles = [
  {
    title: "Accuracy and verification",
    description:
      "We verify facts where possible, clearly state uncertainty, and distinguish confirmed reporting from analysis or opinion.",
  },
  {
    title: "Editorial labeling",
    description:
      "Articles are labeled by format (news, feature, opinion, analysis, interview, sponsored) to help readers understand context.",
  },
  {
    title: "Independence",
    description:
      "Editorial decisions are made independently. Advertorial or sponsored content is clearly labeled when applicable.",
  },
  {
    title: "Fairness and accountability",
    description:
      "We provide reasonable opportunity for clarification where relevant and correct errors promptly through our corrections process.",
  },
];

export default function EditorialPolicyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Policy"
        title="Editorial Policy"
        description="The standards that guide reporting, editing, and publication decisions at The Middle Belt Voice."
      />
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="prose max-w-none">
          <h2>Guiding principles</h2>
          <ul>
            {principles.map((item) => (
              <li key={item.title}>
                <strong>{item.title}:</strong> {item.description}
              </li>
            ))}
          </ul>
          <h2>Use of sources</h2>
          <p>
            We cite sources where appropriate and avoid anonymous attribution
            unless there is a compelling and verifiable reason consistent with
            editorial judgment.
          </p>
          <h2>Corrections</h2>
          <p>
            When factual errors are brought to our attention, we assess them
            promptly and correct material errors with appropriate
            clarification. See our{" "}
            <a href="/corrections">Corrections Policy</a>.
          </p>
        </div>
      </section>
    </>
  );
}
