import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPublicMediaRouter } from "../src/routes/public-media.js";
import { errorHandler, notFoundHandler } from "../src/middleware/error-handler.js";

vi.mock("@aws-sdk/client-s3", async () => {
  const actual = await vi.importActual<any>("@aws-sdk/client-s3");
  const send = vi.fn();
  return {
    ...actual,
    S3Client: vi.fn().mockImplementation(() => ({ send })),
    GetObjectCommand: vi.fn((args) => ({ __cmd: "GetObject", ...args })),
    HeadObjectCommand: vi.fn((args) => ({ __cmd: "HeadObject", ...args })),
    PutObjectCommand: vi.fn(),
    DeleteObjectCommand: vi.fn(),
    __mockSend: send,
  };
});

import { S3Client, HeadObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

describe("public media route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = "test";
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;
    delete process.env.MEDIA_PUBLIC_BASE_URL;
    delete process.env.S3_REGION;
    delete process.env.S3_ENDPOINT;
  });

  it("returns 404 when not found", async () => {
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    app.use(notFoundHandler);
    app.use(errorHandler);
    const res = await request(app).get("/api/media/images/missing.jpg");
    expect(res.status).toBe(404);
  });

  it("redirects to CDN when configured and different host", async () => {
    process.env.MEDIA_PUBLIC_BASE_URL = "https://cdn.example.com";
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    const res = await request(app).get("/api/media/images/photo.jpg");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://cdn.example.com/images/photo.jpg");
  });

  it("prevents self-redirect when base URL is API host", async () => {
    process.env.MEDIA_PUBLIC_BASE_URL = "https://api.example.com";
    process.env.S3_BUCKET = "test-bucket";
    process.env.S3_ACCESS_KEY_ID = "key";
    process.env.S3_SECRET_ACCESS_KEY = "secret";
    process.env.S3_REGION = "us-east-1";
    const instances = (S3Client as any).mock.instances || [];
    const instance = instances[instances.length - 1];
    if (instance?.send) {
      instance.send.mockImplementation(async (cmd: any) => {
        const name = cmd?.constructor?.name;
        if (name === "HeadObjectCommand" || cmd?.__cmd === "HeadObject") {
          return { ContentType: "image/jpeg", ContentLength: 1234 };
        }
        if (name === "GetObjectCommand" || cmd?.__cmd === "GetObject") {
          const { Readable } = await import("node:stream");
          return { Body: Readable.from(Buffer.from("hi")) };
        }
        return {};
      });
    }
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    app.use((err: any, _req: any, res: any, next: any) => {
      if (res.headersSent) return next(err);
      res.status(err.statusCode || 500).json({ error: { code: err.code } });
    });
    const res = await request(app).get("/api/media/images/photo.jpg").set("Host", "api.example.com");
    expect(res.headers.location).toBeUndefined();
  });

  it("returns 404 on NoSuchKey from S3", async () => {
    process.env.NODE_ENV = "production";
    process.env.S3_BUCKET = "test-bucket";
    process.env.S3_ACCESS_KEY_ID = "key";
    process.env.S3_SECRET_ACCESS_KEY = "secret";
    process.env.S3_REGION = "us-east-1";
    const instance = (S3Client as any).mock.instances?.[(S3Client as any).mock.instances.length - 1];
    if (instance?.send) {
      instance.send.mockImplementation(async () => {
        const err: any = new Error("NotFound");
        err.name = "NoSuchKey";
        err.$metadata = { httpStatusCode: 404 };
        throw err;
      });
    }
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    app.use(notFoundHandler);
    app.use(errorHandler);
    const res = await request(app).get("/api/media/images/missing.jpg");
    expect(res.status).toBe(404);
  });
});
