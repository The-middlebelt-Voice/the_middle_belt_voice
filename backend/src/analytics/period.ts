import { z } from "zod";
import { ApiError } from "../errors/api-error.js";

export const ANALYTICS_GRANULARITIES = ["day", "week", "month"] as const;
export type AnalyticsGranularity = (typeof ANALYTICS_GRANULARITIES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 731;

export interface AnalyticsPeriodInput {
  days?: number;
  start?: string;
  end?: string;
  granularity?: AnalyticsGranularity;
}

export interface AnalyticsPeriod {
  start: Date;
  end: Date;
  days: number;
  granularity: AnalyticsGranularity;
}

export const analyticsGranularitySchema = z.enum(ANALYTICS_GRANULARITIES);

export const periodFields = {
  days: z.coerce.number().int().min(1).max(365).optional(),
  start: z.string().trim().min(1).max(40).optional(),
  end: z.string().trim().min(1).max(40).optional(),
  granularity: analyticsGranularitySchema.optional(),
};

function parseDate(value: string, field: string): Date {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `The ${field} value must be a valid date.`,
    );
  }

  return date;
}

export function validatePeriodQuery(
  value: AnalyticsPeriodInput,
  context: z.RefinementCtx,
): void {
  const hasStart = value.start !== undefined;
  const hasEnd = value.end !== undefined;

  if (hasStart !== hasEnd) {
    context.addIssue({
      code: "custom",
      message: "Provide both start and end, or neither.",
    });
    return;
  }

  if (hasStart && hasEnd && value.days !== undefined) {
    context.addIssue({
      code: "custom",
      message: "Use either days or start/end, not both.",
    });
    return;
  }

  if (hasStart && hasEnd) {
    const start = parseDate(value.start as string, "start");
    const end = parseDate(value.end as string, "end");

    if (end.getTime() <= start.getTime()) {
      context.addIssue({
        code: "custom",
        message: "The end date must be later than the start date.",
      });
      return;
    }

    if (end.getTime() - start.getTime() > MAX_RANGE_DAYS * DAY_MS) {
      context.addIssue({
        code: "custom",
        message: `The date range cannot exceed ${MAX_RANGE_DAYS} days.`,
      });
    }
  }
}

function automaticGranularity(days: number): AnalyticsGranularity {
  if (days <= 31) return "day";
  if (days <= 180) return "week";
  return "month";
}

export function resolveAnalyticsPeriod(
  input: AnalyticsPeriodInput,
  now = new Date(),
): AnalyticsPeriod {
  let start: Date;
  let end: Date;
  let days: number;

  if (input.start && input.end) {
    start = parseDate(input.start, "start");
    end = parseDate(input.end, "end");

    if (end.getTime() <= start.getTime()) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "The end date must be later than the start date.",
      );
    }

    const rangeMs = end.getTime() - start.getTime();

    if (rangeMs > MAX_RANGE_DAYS * DAY_MS) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        `The date range cannot exceed ${MAX_RANGE_DAYS} days.`,
      );
    }

    days = Math.max(1, Math.ceil(rangeMs / DAY_MS));
  } else {
    days = input.days ?? 30;
    end = new Date(now);
    start = new Date(end.getTime() - days * DAY_MS);
  }

  return {
    start,
    end,
    days,
    granularity: input.granularity ?? automaticGranularity(days),
  };
}

function bucketStart(date: Date, granularity: AnalyticsGranularity): Date {
  if (granularity === "month") {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  }

  if (granularity === "week") {
    const day = date.getUTCDay();
    const offset = day === 0 ? 6 : day - 1;
    return new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate() - offset,
      ),
    );
  }

  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function nextBucket(
  date: Date,
  granularity: AnalyticsGranularity,
): Date {
  if (granularity === "month") {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1),
    );
  }

  const days = granularity === "week" ? 7 : 1;
  return new Date(date.getTime() + days * DAY_MS);
}

export function dateKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toISOString().slice(0, 10);
}

export function analyticsBuckets(period: AnalyticsPeriod): string[] {
  const buckets: string[] = [];
  let current = bucketStart(period.start, period.granularity);

  while (current.getTime() < period.end.getTime()) {
    buckets.push(dateKey(current));
    current = nextBucket(current, period.granularity);
  }

  return buckets;
}
