import type { ReactNode } from "react";

export type DashboardMetricComparison = {
  previous: number;
  change: number;
  percent: number | null;
  unit?: "count" | "percentage-point";
};

export function formatMetricNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

function MetricComparison({
  comparison,
}: {
  comparison: DashboardMetricComparison;
}) {
  const { previous, change, percent, unit = "count" } = comparison;
  const isPercentagePoint = unit === "percentage-point";
  const hasBaseline = previous > 0;
  const isUp = change > 0;
  const isDown = change < 0;

  let text: string;

  if (!hasBaseline) {
    text = isUp
      ? "New activity this period · no prior-period baseline"
      : "No prior-period baseline";
  } else if (change === 0) {
    text = "No change from the previous period";
  } else if (isPercentagePoint) {
    text = `${isUp ? "Up" : "Down"} ${formatMetricNumber(
      Math.abs(change),
    )} percentage points vs previous period (${formatMetricNumber(
      previous,
    )}%)`;
  } else {
    const percentText =
      percent === null
        ? ""
        : ` (${isUp ? "+" : ""}${formatMetricNumber(percent)}%)`;

    text = `${isUp ? "Up" : "Down"} ${formatMetricNumber(
      Math.abs(change),
    )}${percentText} vs previous period (${formatMetricNumber(previous)})`;
  }

  return (
    <p
      className={[
        "text-xs leading-relaxed",
        !hasBaseline || change === 0
          ? "text-slate-muted"
          : isUp
            ? "text-success"
            : isDown
              ? "text-error"
              : "text-slate-muted",
      ].join(" ")}
    >
      {text}
    </p>
  );
}

type DashboardMetricCardProps = {
  label: string;
  value: string;
  scope?: string;
  description?: string;
  comparison?: DashboardMetricComparison;
  footnote?: ReactNode;
};

export function DashboardMetricCard({
  label,
  value,
  scope,
  description,
  comparison,
  footnote,
}: DashboardMetricCardProps) {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
          {label}
        </p>
        {scope ? (
          <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-slate-muted">
            {scope}
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-editorial text-3xl font-semibold tabular-nums text-midnight">
        {value}
      </p>
      {description ? (
        <p className="mt-1 text-xs leading-relaxed text-slate-muted">
          {description}
        </p>
      ) : null}
      {comparison ? (
        <div className="mt-3 border-t border-line pt-2.5">
          <MetricComparison comparison={comparison} />
        </div>
      ) : null}
      {footnote ? (
        <div className="mt-2 text-xs leading-relaxed text-slate-muted">
          {footnote}
        </div>
      ) : null}
    </div>
  );
}
