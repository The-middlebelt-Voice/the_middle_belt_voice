import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  headingId?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
  headingId,
}: SectionHeadingProps) {
  return (
    <div
      className={[
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-ink">
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={headingId}
          className="mt-2 text-balance font-editorial text-3xl font-semibold leading-tight text-midnight sm:text-4xl"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-3 text-pretty leading-relaxed text-slate-muted">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
