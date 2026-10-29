import type { AdminAnalyticsGranularity } from "@/lib/admin-api";

export function formatAnalyticsBucketLabel(
  value: string,
  granularity: AdminAnalyticsGranularity,
): string {
  const date = new Date(`${value}T00:00:00Z`);

  if (granularity === "month") {
    return date.toLocaleDateString("en-NG", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  return date.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function shouldShowAnalyticsLabel(
  index: number,
  total: number,
): boolean {
  if (total <= 8) return true;
  if (index === 0 || index === total - 1) return true;
  return index % Math.ceil(total / 6) === 0;
}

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
