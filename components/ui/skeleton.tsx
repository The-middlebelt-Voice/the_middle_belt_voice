import type { ComponentProps } from "react";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={[
        "rounded-md skeleton-shimmer",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
