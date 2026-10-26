import type { ReactNode } from "react";

type NoticeProps = {
  title: string;
  children: ReactNode;
  tone?: "info" | "warning";
  className?: string;
};

const toneClassNames = {
  info: "border-midnight/15 bg-mist",
  warning: "border-gold/40 bg-gold-soft/25",
} as const;

export function Notice({
  title,
  children,
  tone = "info",
  className,
}: NoticeProps) {
  return (
    <div
      className={[
        "rounded-xl border p-5 text-sm leading-relaxed text-charcoal",
        toneClassNames[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <p className="font-semibold text-midnight">{title}</p>
      <div className="mt-2 text-slate-muted">{children}</div>
    </div>
  );
}
