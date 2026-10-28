import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPublicMediaRouter } from "../src/routes/public-media.js";
import { errorHandler, notFoundHandler } from "../src/middleware/error-handler.js";

describe("public media route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = "test";
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;
    delete process.env.MEDIA_PUBLIC_BASE_URL;
  });

  it("returns 404 when not found", async () => {
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    app.use(notFoundHandler);
    app.use(errorHandler);
    const res = await request(app).get("/api/media/images/missing.jpg");
    expect(res.status).toBe(404);
  });
});
