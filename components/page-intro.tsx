import type { ReactNode } from "react";

type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: PageIntroProps) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-ink">
          {eyebrow}
        </p>
        <h1 className="mt-4 max-w-4xl text-balance font-editorial text-4xl font-semibold leading-[1.08] text-midnight sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-3xl text-pretty text-lg leading-relaxed text-slate-muted">
          {description}
        </p>
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </header>
  );
}
