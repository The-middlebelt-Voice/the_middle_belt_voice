import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPublicMediaRouter } from "../src/routes/public-media.js";

vi.mock("@aws-sdk/client-s3", async () => {
  const actual = await vi.importActual<any>("@aws-sdk/client-s3");
  return {
    ...actual,
    S3Client: vi.fn().mockImplementation(() => ({ send: vi.fn() })),
    GetObjectCommand: vi.fn((args) => ({ __cmd: "GetObject", ...args })),
    HeadObjectCommand: vi.fn((args) => ({ __cmd: "HeadObject", ...args })),
    PutObjectCommand: vi.fn(),
    DeleteObjectCommand: vi.fn(),
  };
});

import { S3Client } from "@aws-sdk/client-s3";

describe("public media route stream", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = "test";
    delete process.env.MEDIA_PUBLIC_BASE_URL;
  });

  it("stream from S3", async () => {
    process.env.NODE_ENV = "production";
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
          return { ContentType: "image/png", ContentLength: 5 };
        }
        if (name === "GetObjectCommand" || cmd?.__cmd === "GetObject") {
          const { Readable } = await import("node:stream");
          return { Body: Readable.from(Buffer.from("hello")) };
        }
        return {};
      });
    }
    const app = express();
    app.use("/api/media", createPublicMediaRouter());
    const res = await request(app).get("/api/media/images/test.png");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBeDefined();
  });
});
