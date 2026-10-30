import type { Express } from "express";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

describe("CORS preflight", () => {
  let app: Express;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.CORS_ORIGINS = "http://localhost:3000";

    const { createApp } = await import("../src/app.js");
    app = createApp({ contentRevalidator: async () => {} });
  }, 30_000);

  it("allows the reader visitor header for interaction requests", async () => {
    const response = await request(app)
      .options("/api/articles/example/interactions")
      .set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "GET")
      .set(
        "Access-Control-Request-Headers",
        "x-mbv-visitor,content-type",
      );

    expect(response.status).toBe(204);
    expect(
      String(response.headers["access-control-allow-origin"]),
    ).toBe("http://localhost:3000");
    expect(
      String(response.headers["access-control-allow-headers"]).toLowerCase(),
    ).toContain("x-mbv-visitor");
  });
});
