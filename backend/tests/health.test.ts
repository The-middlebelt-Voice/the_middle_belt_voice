import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();

const requestIdPattern = /^[A-Za-z0-9._-]{1,128}$/;

describe("health endpoint", () => {
  it("reports service health without exposing internals", async () => {
    const response = await request(app).get("/api/health").expect(200);

    expect(response.body).toMatchObject({
      status: "ok",
      service: "the-middle-belt-voice-api",
    });
    expect(typeof response.body.timestamp).toBe("string");
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-request-id"]).toMatch(requestIdPattern);

    const serializedBody = JSON.stringify(response.body).toLowerCase();
    expect(serializedBody).not.toContain("secret");
    expect(serializedBody).not.toContain("password");
    expect(serializedBody).not.toContain("database");
  });

  it("does not expose a route for unsupported methods", async () => {
    await request(app).post("/api/health").expect(404);
  });
});

describe("request handling", () => {
  it("returns a consistent not-found response", async () => {
    const response = await request(app).get("/api/does-not-exist").expect(404);

    expect(response.body).toMatchObject({
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
        requestId: response.headers["x-request-id"],
      },
    });
  });

  it("preserves a valid incoming request ID", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("X-Request-Id", "web-client-123")
      .expect(200);

    expect(response.headers["x-request-id"]).toBe("web-client-123");
  });

  it("replaces an invalid incoming request ID", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("X-Request-Id", "invalid request id")
      .expect(200);

    expect(response.headers["x-request-id"]).toMatch(requestIdPattern);
    expect(response.headers["x-request-id"]).not.toBe("invalid request id");
  });

  it("rejects malformed JSON safely", async () => {
    const response = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{")
      .expect(400);

    expect(response.body).toMatchObject({
      error: {
        code: "INVALID_JSON",
        message: "The request body could not be parsed as JSON.",
        requestId: response.headers["x-request-id"],
      },
    });
  });

  it("rejects request bodies over the configured limit", async () => {
    const oversizedBody = JSON.stringify({
      payload: "x".repeat(1024 * 1024 + 10),
    });

    const response = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send(oversizedBody)
      .expect(413);

    expect(response.body).toMatchObject({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        requestId: response.headers["x-request-id"],
      },
    });
  });
});

describe("CORS policy", () => {
  it("allows the configured frontend origin", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:3000")
      .expect(200);

    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000",
    );
  });

  it("does not grant access to unapproved origins", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted.example")
      .expect(200);

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
