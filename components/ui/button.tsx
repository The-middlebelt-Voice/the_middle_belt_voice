import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "gold"
  | "outline"
  | "destructive";

/**
 * Base button styles.
 * btn-transition applies background, border, color, shadow at 150 ms (§14:
 * "button hover or active: 120–180 ms").
 */
const baseClassName =
  "btn-transition inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold tracking-wide disabled:cursor-not-allowed disabled:opacity-50 focus-ring";

const variantClassNames: Record<ButtonVariant, string> = {
  primary:
    "bg-midnight text-white hover:bg-midnight-soft active:bg-midnight-deep",
  secondary:
    "border border-line bg-white text-midnight hover:border-midnight/30 hover:bg-mist active:bg-mist-dark",
  ghost:
    "text-midnight hover:bg-midnight/6 active:bg-midnight/10",
  gold:
    "bg-gold text-white hover:bg-accent-dark active:bg-accent-dark",
  outline:
    "border border-midnight/20 text-midnight hover:bg-midnight hover:text-white hover:border-midnight active:bg-midnight-deep",
  destructive:
    "bg-error text-white hover:bg-error/90 active:bg-error/80",
};

export function buttonClassName({
  variant = "primary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
} = {}) {
  return [baseClassName, variantClassNames[variant], className]
    .filter(Boolean)
    .join(" ");
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
};

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClassName({ variant, className })} {...props} />
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  /**
   * Show a spinner and disable the button while an async operation is in
   * progress. §14: "show a spinner only when useful, keep size stable."
   */
  loading?: boolean;
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClassName({ variant, className })}
      {...props}
    >
      {loading ? (
        <>
          {/* Spinner: 700 ms linear spin per animate-spin utility */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="size-4 animate-spin"
          >
            <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
            <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
          </svg>
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
