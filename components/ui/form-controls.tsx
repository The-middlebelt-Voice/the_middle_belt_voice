import type { ComponentProps, ReactNode } from "react";

const controlClassName =
  "field-transition min-h-11 w-full rounded-lg border border-midnight/20 bg-white px-3.5 py-2.5 text-base text-charcoal shadow-sm placeholder:text-slate-muted/70 hover:border-midnight/35 focus:border-midnight focus:outline-none disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate-muted";

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
};

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-midnight"
      >
        {label}
      </label>
      {hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1 text-sm text-slate-muted">
          {hint}
        </p>
      ) : null}
      <div className="mt-2">{children}</div>
      {error ? (
        <p
          id={`${htmlFor}-error`}
          className="animate-fade-in mt-1.5 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={[controlClassName, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={[controlClassName, "min-h-32 resize-y", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={[controlClassName, "appearance-none pr-9", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
