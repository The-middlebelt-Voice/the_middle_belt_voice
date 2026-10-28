export function formatAnalyticsNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

export function formatAnalyticsRate(value: number | null): string {
  return value === null ? "—" : `${formatAnalyticsNumber(value)}%`;
}

export function formatAnalyticsDate(value: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
