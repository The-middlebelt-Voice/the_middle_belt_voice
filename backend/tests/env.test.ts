import { describe, expect, it } from "vitest";
import {
  parseEnvironment,
  resolveCorsOrigins,
} from "../src/config/env.js";

describe("environment validation", () => {
  it("applies safe development defaults", () => {
    const environment = parseEnvironment({ NODE_ENV: "development" });

    expect(environment.PORT).toBe(4000);
    expect(environment.API_PREFIX).toBe("/api");
    expect(environment.REQUEST_BODY_LIMIT).toBe("1mb");
    expect(environment.SHUTDOWN_TIMEOUT_MS).toBe(10000);
    expect(environment.DATABASE_URL).toBeUndefined();
    expect(environment.DATABASE_SSL).toBe(false);
    expect(environment.DATABASE_SSL_CA).toBeUndefined();
    expect(environment.REDIS_URL).toBeUndefined();
    expect(environment.AUTH_SESSION_TTL_MINUTES).toBe(480);
    expect(environment.AUTH_RESET_TOKEN_TTL_MINUTES).toBe(30);
    expect(environment.AUTH_COOKIE_SAMESITE).toBe("lax");
    expect(environment.TRUST_PROXY_HOPS).toBe(0);
  });

  it("rejects an invalid port without echoing the value", () => {
    let message = "";

    try {
      parseEnvironment({
        NODE_ENV: "development",
        PORT: "super-secret-port",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("PORT");
    expect(message).not.toContain("super-secret-port");
  });

  it("requires explicit CORS origins in production", () => {
    expect(() =>
      parseEnvironment({ NODE_ENV: "production" }),
    ).toThrow(/CORS_ORIGINS is required/);
  });

  it("accepts production configuration with all required services", () => {
    const environment = parseEnvironment({
      NODE_ENV: "production",
      CORS_ORIGINS: "https://www.example.com",
      DATABASE_URL: "postgresql://app:placeholder@localhost:5432/app",
      REDIS_URL: "rediss://:placeholder@localhost:6379",
      CONTENT_REVALIDATION_URL: "https://www.example.com/api/revalidate",
      CONTENT_REVALIDATION_SECRET: "x".repeat(32),
      S3_BUCKET: "bucket",
      S3_ACCESS_KEY_ID: "key",
      S3_SECRET_ACCESS_KEY: "secret",
      S3_REGION: "us-east-1",
    });

    expect(environment.NODE_ENV).toBe("production");
    expect(environment.DATABASE_SSL).toBe(false);
    expect(environment.REDIS_URL).toBe(
      "rediss://:placeholder@localhost:6379",
    );
    expect(environment.CONTENT_REVALIDATION_URL).toBe(
      "https://www.example.com/api/revalidate",
    );
  });

  it("requires public cache revalidation in production", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://www.example.com",
        DATABASE_URL: "postgresql://app:placeholder@localhost:5432/app",
        REDIS_URL: "redis://localhost:6379",
      }),
    ).toThrow(/CONTENT_REVALIDATION_URL and CONTENT_REVALIDATION_SECRET/);
  });

  it("requires revalidation URL and secret to be configured together", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "development",
        CONTENT_REVALIDATION_URL: "https://www.example.com/api/revalidate",
      }),
    ).toThrow(/must be configured together/);
  });

  it("parses the scheduled publishing interval", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      CONTENT_PUBLISH_INTERVAL_MS: "0",
    });

    expect(environment.CONTENT_PUBLISH_INTERVAL_MS).toBe(0);
  });

  it("requires a database URL in production", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://www.example.com",
        REDIS_URL: "redis://localhost:6379",
      }),
    ).toThrow(/DATABASE_URL is required/);
  });

  it("requires a Redis URL in production", () => {
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://www.example.com",
        DATABASE_URL: "postgresql://app:placeholder@localhost:5432/app",
      }),
    ).toThrow(/REDIS_URL is required/);
  });

  it("treats an empty Redis URL as unset outside production", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      REDIS_URL: "",
    });

    expect(environment.REDIS_URL).toBeUndefined();
  });

  it("rejects non-Redis URLs without echoing them", () => {
    let message = "";

    try {
      parseEnvironment({
        NODE_ENV: "development",
        REDIS_URL: "https://user:super-secret@example.com",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("REDIS_URL");
    expect(message).not.toContain("super-secret");
  });

  it("validates authentication settings", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      AUTH_SESSION_TTL_MINUTES: "60",
      AUTH_RESET_TOKEN_TTL_MINUTES: "15",
      AUTH_COOKIE_SAMESITE: "strict",
      TRUST_PROXY_HOPS: "2",
    });

    expect(environment.AUTH_SESSION_TTL_MINUTES).toBe(60);
    expect(environment.AUTH_RESET_TOKEN_TTL_MINUTES).toBe(15);
    expect(environment.AUTH_COOKIE_SAMESITE).toBe("strict");
    expect(environment.TRUST_PROXY_HOPS).toBe(2);
  });

  it("parses the database SSL setting", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      DATABASE_SSL: "true",
    });

    expect(environment.DATABASE_SSL).toBe(true);
  });

  it("normalizes an escaped database SSL certificate", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      DATABASE_SSL: "true",
      DATABASE_SSL_CA:
        "-----BEGIN CERTIFICATE-----\\nMIIBtest\\n-----END CERTIFICATE-----",
    });

    expect(environment.DATABASE_SSL_CA).toBe(
      "-----BEGIN CERTIFICATE-----\nMIIBtest\n-----END CERTIFICATE-----",
    );
  });

  it("rejects an invalid database SSL certificate without echoing it", () => {
    let message = "";

    try {
      parseEnvironment({
        NODE_ENV: "test",
        DATABASE_SSL_CA: "super-secret-invalid-certificate",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("DATABASE_SSL_CA");
    expect(message).not.toContain("super-secret-invalid-certificate");
  });

  it("rejects non-PostgreSQL database URLs without echoing them", () => {
    let message = "";

    try {
      parseEnvironment({
        NODE_ENV: "development",
        DATABASE_URL: "mysql://user:super-secret@localhost/app",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("DATABASE_URL");
    expect(message).not.toContain("super-secret");
  });

  it("normalizes and de-duplicates CORS origins", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      CORS_ORIGINS:
        "http://localhost:3000, https://example.com/, https://example.com",
    });

    expect(resolveCorsOrigins(environment)).toEqual([
      "http://localhost:3000",
      "https://example.com",
    ]);
  });

  it("accepts pipe- and whitespace-separated CORS origins", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      CORS_ORIGINS:
        "https://example.com/ || http://localhost:3000\nhttps://staging.example.com",
    });

    expect(resolveCorsOrigins(environment)).toEqual([
      "https://example.com",
      "http://localhost:3000",
      "https://staging.example.com",
    ]);
  });

  it("rejects malformed CORS origins without echoing them", () => {
    const environment = parseEnvironment({
      NODE_ENV: "test",
      CORS_ORIGINS: "not-a-real-origin",
    });

    expect(() => resolveCorsOrigins(environment)).toThrow(
      /CORS_ORIGINS contains an invalid URL/,
    );
  });
});
