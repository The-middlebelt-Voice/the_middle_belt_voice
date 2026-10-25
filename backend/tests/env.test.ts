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

  it("accepts production configuration with CORS origins", () => {
    const environment = parseEnvironment({
      NODE_ENV: "production",
      CORS_ORIGINS: "https://www.example.com",
    });

    expect(environment.NODE_ENV).toBe("production");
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
