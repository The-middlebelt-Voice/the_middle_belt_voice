import type { ComponentProps } from "react";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={[
        "rounded-md bg-line motion-safe:animate-pulse",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
