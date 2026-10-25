import type { ReactNode } from "react";

type EmptyStateProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  eyebrow,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={[
        "rounded-2xl border border-dashed border-midnight/20 bg-white p-7 sm:p-10",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="h-1 w-12 rounded-full bg-gold" aria-hidden="true" />
      {eyebrow ? (
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-slate-muted">
          {eyebrow}
        </p>
      ) : null}
      <h3 className="mt-2 text-balance font-editorial text-2xl font-semibold text-midnight sm:text-3xl">
        {title}
      </h3>
      <p className="mt-3 max-w-xl text-pretty leading-relaxed text-slate-muted">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
