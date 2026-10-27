import type { ReactNode } from "react";

type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  /** Use dark navy background variant */
  dark?: boolean;
};

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
  dark = false,
}: PageIntroProps) {
  return (
    <header
      className={[
        "border-b",
        dark
          ? "border-white/10 bg-midnight text-white"
          : "border-line bg-white",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="h-0.5 w-8 bg-gold" aria-hidden="true" />
            <p
              className={[
                "text-[0.65rem] font-semibold uppercase tracking-[0.22em]",
                dark ? "text-gold/80" : "text-gold-ink",
              ].join(" ")}
            >
              {eyebrow}
            </p>
          </div>
          <h1
            className={[
              "mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl",
              dark ? "text-white" : "text-midnight",
            ].join(" ")}
          >
            {title}
          </h1>
          <p
            className={[
              "mt-5 max-w-3xl text-pretty text-lg leading-relaxed",
              dark ? "text-white/70" : "text-slate-muted",
            ].join(" ")}
          >
            {description}
          </p>
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
      </div>
    </header>
  );
}
