import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  headingId?: string;
  /** Dark variant for navy backgrounds */
  dark?: boolean;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
  headingId,
  dark = false,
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
          <div className="flex items-center gap-2.5">
            <div className="h-0.5 w-6 bg-gold" aria-hidden="true" />
            <p
              className={[
                "text-[0.65rem] font-semibold uppercase tracking-[0.2em]",
                dark ? "text-gold/80" : "text-gold-ink",
              ].join(" ")}
            >
              {eyebrow}
            </p>
          </div>
        ) : null}
        <h2
          id={headingId}
          className={[
            "mt-2 text-balance font-editorial text-3xl font-semibold leading-tight sm:text-4xl",
            dark ? "text-white" : "text-midnight",
          ].join(" ")}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={[
              "mt-3 text-pretty leading-relaxed",
              dark ? "text-white/60" : "text-slate-muted",
            ].join(" ")}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
