import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z
    .string()
    .regex(
      /^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/,
      "Must be an absolute path with URL-safe segments",
    )
    .default("/api"),
  CORS_ORIGINS: z.string().optional(),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  REQUEST_BODY_LIMIT: z
    .string()
    .regex(/^\d+(?:b|kb|mb)$/i, "Must be a size such as 100kb or 1mb")
    .default("1mb"),
  SHUTDOWN_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(30000)
    .default(10000),
  DATABASE_URL: z
    .string()
    .trim()
    .url("Must be a valid PostgreSQL connection URL")
    .refine(
      (value) => /^postgres(?:ql)?:\/\//i.test(value),
      "Must use a postgres:// or postgresql:// URL",
    )
    .optional(),
  DATABASE_SSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  DATABASE_SSL_CA: z
    .string()
    .trim()
    .transform((value) => value.replace(/\\n/g, "\n"))
    .refine(
      (value) =>
        value.startsWith("-----BEGIN CERTIFICATE-----") &&
        value.endsWith("-----END CERTIFICATE-----"),
      "Must be a PEM-encoded certificate",
    )
    .optional(),
  REDIS_URL: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z
      .string()
      .trim()
      .url("Must be a valid Redis connection URL")
      .refine(
        (value) => /^rediss?:\/\//i.test(value),
        "Must use a redis:// or rediss:// URL",
      )
      .optional(),
  ),
  AUTH_SESSION_TTL_MINUTES: z.coerce
    .number()
    .int()
    .min(15)
    .max(10080)
    .default(480),
  AUTH_RESET_TOKEN_TTL_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(120)
    .default(30),
  AUTH_COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  CONTENT_REVALIDATION_URL: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Must use an http or https URL",
    )
    .optional(),
  CONTENT_REVALIDATION_SECRET: z.string().min(32).max(512).optional(),
  CONTENT_PUBLISH_INTERVAL_MS: z.coerce
    .number()
    .int()
    .min(0)
    .max(3_600_000)
    .default(60_000),

  // ── Transactional email ──────────────────────────────────────────────────────

  /**
   * SMTP connection string for the transactional email provider.
   * Example: smtp://user:password@smtp.example.com:587
   * Use smtps:// for implicit TLS on port 465.
   * When unset the email service runs in "no-op" mode and logs emails
   * without sending them (development and test default).
   */
  EMAIL_SMTP_URL: z.preprocess(
    (value) => {
      if (typeof value !== "string" || value.trim() === "") {
        return undefined;
      }
      // If the value does not look like an SMTP URL, treat it as unset so
      // the email adapter runs in no-op mode rather than crashing startup.
      // This handles API-key-style provider values that some providers use
      // instead of a full SMTP connection string.
      if (!/^smtps?:\/\//i.test(value.trim())) {
        return undefined;
      }
      return value.trim();
    },
    z
      .string()
      .url("Must be a valid SMTP connection URL")
      .optional(),
  ),

  /**
   * The email address used in the From header.
   * Example: "The Middle Belt Voice <noreply@middlebeltvoice.ng>"
   */
  EMAIL_FROM: z.string().trim().min(5).max(256).optional(),

  /**
   * Base URL of the public website, used to build links in email templates.
   * Example: https://www.middlebeltvoice.ng
   * Falls back to CORS_ORIGINS when unset.
   */
  EMAIL_SITE_BASE_URL: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z
      .string()
      .trim()
      .url("Must be a valid URL")
      .refine(
        (value) => /^https?:\/\//i.test(value),
        "Must use http or https",
      )
      .optional(),
  ),

  /**
   * Secret used to verify incoming email-provider webhook signatures (HMAC-SHA256).
   * Must be at least 32 characters. When unset, webhook signature verification
   * is skipped and the endpoint returns 501.
   */
  EMAIL_WEBHOOK_SECRET: z.string().trim().min(32).max(512).optional(),
});

export type Environment = z.infer<typeof environmentSchema>;

export function parseEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): Environment {
  const result = environmentSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => {
        const field = issue.path.join(".") || "environment";
        return `${field}: ${issue.message}`;
      })
      .join("; ");

    throw new Error(`Invalid environment configuration - ${details}`);
  }

  if (
    result.data.NODE_ENV === "production" &&
    !result.data.CORS_ORIGINS?.trim()
  ) {
    throw new Error(
      "Invalid environment configuration - CORS_ORIGINS is required in production",
    );
  }

  if (result.data.NODE_ENV === "production" && !result.data.DATABASE_URL) {
    throw new Error(
      "Invalid environment configuration - DATABASE_URL is required in production",
    );
  }

  if (result.data.NODE_ENV === "production" && !result.data.REDIS_URL) {
    throw new Error(
      "Invalid environment configuration - REDIS_URL is required in production for shared rate limiting",
    );
  }

  if (
    Boolean(result.data.CONTENT_REVALIDATION_URL) !==
    Boolean(result.data.CONTENT_REVALIDATION_SECRET)
  ) {
    throw new Error(
      "Invalid environment configuration - CONTENT_REVALIDATION_URL and CONTENT_REVALIDATION_SECRET must be configured together",
    );
  }

  if (
    result.data.NODE_ENV === "production" &&
    !result.data.CONTENT_REVALIDATION_URL
  ) {
    throw new Error(
      "Invalid environment configuration - CONTENT_REVALIDATION_URL and CONTENT_REVALIDATION_SECRET are required in production",
    );
  }

  if (
    result.data.NODE_ENV === "production" &&
    result.data.EMAIL_SMTP_URL &&
    !result.data.EMAIL_FROM
  ) {
    throw new Error(
      "Invalid environment configuration - EMAIL_FROM is required when EMAIL_SMTP_URL is set",
    );
  }

  return result.data;
}

export function resolveCorsOrigins(environment: Environment): string[] {
  const configured =
    environment.CORS_ORIGINS?.trim() || "http://localhost:3000";
  const origins = new Set<string>();

  for (const value of configured.split(",")) {
    const candidate = value.trim();

    if (!candidate) {
      continue;
    }

    let url: URL;

    try {
      url = new URL(candidate);
    } catch {
      throw new Error(
        "Invalid environment configuration - CORS_ORIGINS contains an invalid URL",
      );
    }

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error(
        "Invalid environment configuration - CORS_ORIGINS must use http or https",
      );
    }

    if (url.pathname !== "/" || url.search || url.hash) {
      throw new Error(
        "Invalid environment configuration - CORS_ORIGINS entries must be origins without paths",
      );
    }

    origins.add(url.origin);
  }

  if (origins.size === 0) {
    throw new Error(
      "Invalid environment configuration - CORS_ORIGINS must contain at least one origin",
    );
  }

  return [...origins];
}

export const env = parseEnvironment();
