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
   * Brevo transactional email API key (starts with "xkeysib-").
   * When set together with EMAIL_FROM, email is sent over HTTPS via the
   * Brevo API, which takes priority over EMAIL_SMTP_URL. Useful on hosts
   * that block outbound SMTP ports. Never logged or exposed.
   */
  BREVO_API_KEY: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z.string().trim().min(20).max(512).optional(),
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

  // ── Media / file storage ─────────────────────────────────────────────────────

  /**
   * S3-compatible API endpoint. For AWS S3 leave unset and set S3_REGION.
   * For other providers (e.g. Cloudflare R2, MinIO, Backblaze B2) set this
   * to the full https:// endpoint URL.
   * Example: https://<account-id>.r2.cloudflarestorage.com
   */
  S3_ENDPOINT: z.preprocess(
    (v) => {
      if (typeof v !== "string") return undefined;
      const s = v.trim();
      // Treat empty strings and placeholder values (contain < >) as unset.
      if (s === "" || s.includes("<") || s.includes(">")) return undefined;
      return s;
    },
    z
      .string()
      .trim()
      .url("S3_ENDPOINT must be a valid HTTPS URL")
      .refine((v) => /^https?:\/\//i.test(v), "S3_ENDPOINT must use http or https")
      .optional(),
  ),

  /**
   * AWS region for S3 API calls.
   * Required when using AWS S3. Optional for S3-compatible providers.
   * Example: us-east-1
   */
  S3_REGION: z.preprocess(
    (v) => {
      if (typeof v !== "string") return undefined;
      const s = v.trim();
      if (s === "" || s.includes("<") || s.includes(">")) return undefined;
      return s;
    },
    z.string().trim().min(1).max(64).optional(),
  ),

  /**
   * S3 bucket name for all media uploads.
   * Example: my-publication-media
   */
  S3_BUCKET: z.preprocess(
    (v) => {
      if (typeof v !== "string") return undefined;
      const s = v.trim();
      if (s === "" || s.includes("<") || s.includes(">")) return undefined;
      return s;
    },
    z.string().trim().min(1).max(255).optional(),
  ),

  /**
   * S3-compatible access key ID.
   * Required when S3_BUCKET is set.
   */
  S3_ACCESS_KEY_ID: z.preprocess(
    (v) => {
      if (typeof v !== "string") return undefined;
      const s = v.trim();
      if (s === "" || s.includes("<") || s.includes(">")) return undefined;
      return s;
    },
    z.string().trim().min(1).max(256).optional(),
  ),

  /**
   * S3-compatible secret access key.
   * Required when S3_BUCKET is set. Never logged or exposed.
   */
  S3_SECRET_ACCESS_KEY: z.preprocess(
    (v) => {
      if (typeof v !== "string") return undefined;
      const s = v.trim();
      if (s === "" || s.includes("<") || s.includes(">")) return undefined;
      return s;
    },
    z.string().trim().min(1).max(512).optional(),
  ),

  /**
   * Maximum upload file size in bytes.
   * Defaults to 20 MiB. Applies to all uploads.
   */
  MEDIA_MAX_BYTES: z.coerce
    .number()
    .int()
    .min(1024)
    .max(104_857_600)
    .default(20_971_520),

  /**
   * Base public URL for media assets marked public.
   * For S3/CDN deployments, set this to the CDN origin (no trailing slash).
   * For local disk storage in development, leave unset; the API serves files
   * under /api/media/<objectKey>.
   * Example: https://media.middlebeltvoice.ng
   */
  MEDIA_PUBLIC_BASE_URL: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .url("MEDIA_PUBLIC_BASE_URL must be a valid URL")
      .refine(
        (v) => /^https?:\/\//i.test(v),
        "MEDIA_PUBLIC_BASE_URL must use http or https",
      )
      .optional(),
  ),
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
    (result.data.EMAIL_SMTP_URL || result.data.BREVO_API_KEY) &&
    !result.data.EMAIL_FROM
  ) {
    throw new Error(
      "Invalid environment configuration - EMAIL_FROM is required when EMAIL_SMTP_URL or BREVO_API_KEY is set",
    );
  }

  // S3 credential co-requirement: if any S3 storage var is set, all required
  // ones must be present together. Enforced in all environments so partial
  // S3 configuration does not produce confusing runtime errors.
  // In development/test, having S3_BUCKET without credentials is only an error
  // when the bucket was actually configured (not just a leftover placeholder).
  const hasS3Bucket = Boolean(result.data.S3_BUCKET);
  const hasS3Key = Boolean(result.data.S3_ACCESS_KEY_ID);
  const hasS3Secret = Boolean(result.data.S3_SECRET_ACCESS_KEY);

  if (result.data.NODE_ENV === "production") {
    if (!hasS3Bucket || !hasS3Key || !hasS3Secret) {
      throw new Error(
        "Invalid environment configuration - S3_BUCKET, S3_ACCESS_KEY_ID, S3_REGION (or valid S3_ENDPOINT) and S3_SECRET_ACCESS_KEY are required in production",
      );
    }
  }

  if ((hasS3Key || hasS3Secret) && !hasS3Bucket) {
    throw new Error(
      "Invalid environment configuration - S3_BUCKET is required when S3 credentials are set",
    );
  }

  return result.data;
}

export function resolveCorsOrigins(environment: Environment): string[] {
  const configured =
    environment.CORS_ORIGINS?.trim() || "http://localhost:3000";
  const origins = new Set<string>();

  for (const value of configured.split(/[\s,;|]+/)) {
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